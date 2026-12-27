import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";
import type { Slide } from "../../models";
import { SlideThumb } from "../canvas/SlideThumb";
import { MenuItem } from "../contextMenu";
import { clampMenuPosition, useContextMenuDismiss, useMenuPortalHost } from "../contextMenuUtils";

interface SlideSorterProps {
  slides: Slide[];
  activeIndex: number;
  /** Ids of slides in a multi-selection (Ctrl+A / Ctrl+click). */
  selectedSlideIds?: string[];
  /** Ctrl/Cmd+click: add or remove one slide from the selection. */
  onToggleSelect?: (slideId: string) => void;
  editable: boolean;
  cutSlideId: string | null;
  exitingSlideId: string | null;
  canPaste: boolean;
  onSelect: (index: number) => void;
  onDelete: (index: number) => void;
  onMove: (from: number, to: number) => void;
  onDuplicate: (index: number) => void;
  onCopy: (index: number) => void;
  onCut: (index: number) => void;
  onPaste: (index: number) => void;
}

const THUMB_WIDTH = 156;
const MENU_WIDTH = 224;
const MENU_HEIGHT = 250;

interface ContextMenuState {
  index: number;
  x: number;
  y: number;
}

interface SlideContextMenuProps {
  state: ContextMenuState;
  editable: boolean;
  canPaste: boolean;
  canDelete: boolean;
  onClose: () => void;
  onCopy: () => void;
  onCut: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function SlideContextMenu({
  state,
  editable,
  canPaste,
  canDelete,
  onClose,
  onCopy,
  onCut,
  onPaste,
  onDuplicate,
  onDelete,
}: SlideContextMenuProps) {
  const { t } = useTranslation("slides");
  const { left, top } = clampMenuPosition(state, MENU_WIDTH, MENU_HEIGHT);
  useContextMenuDismiss("data-slide-context-menu", onClose);
  const host = useMenuPortalHost();
  if (!host) return null;

  const run = (action: () => void) => {
    action();
    onClose();
  };

  return createPortal(
    <div
      role="menu"
      aria-label={t("sorter.menuLabel")}
      data-slide-context-menu
      className="slides-context-menu fixed z-9996 w-56 rounded-xl border border-border-hi/70 bg-ink-200/95 p-1.5 shadow-2xl backdrop-blur-xl"
      style={{ left, top }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <MenuItem
        label={t("sorter.cut")}
        shortcut="Ctrl+X"
        icon={<Icon.X size={14} />}
        disabled={!editable}
        autoFocus={editable}
        onClick={() => run(onCut)}
      />
      <MenuItem
        label={t("sorter.copy")}
        shortcut="Ctrl+C"
        icon={<Icon.Copy size={14} />}
        autoFocus={!editable}
        onClick={() => run(onCopy)}
      />
      <MenuItem
        label={t("sorter.paste")}
        shortcut="Ctrl+V"
        icon={<Icon.Clipboard size={14} />}
        disabled={!editable || !canPaste}
        onClick={() => run(onPaste)}
      />
      <div className="my-1 h-px bg-border/60" />
      <MenuItem
        label={t("sorter.duplicate")}
        shortcut="Ctrl+D"
        icon={<Icon.Plus size={14} />}
        disabled={!editable}
        onClick={() => run(onDuplicate)}
      />
      <MenuItem
        label={t("sorter.delete")}
        shortcut="Del"
        icon={<Icon.Trash size={14} />}
        disabled={!editable || !canDelete}
        danger
        onClick={() => run(onDelete)}
      />
    </div>,
    host,
  );
}

/**
 * Filmstrip of slide thumbnails. Each thumbnail is the real canvas content scaled down, so what the
 * user sees here is exactly what the slide contains — no separate preview rendering path to drift.
 */
export function SlideSorter({
  slides,
  activeIndex,
  selectedSlideIds,
  onToggleSelect,
  editable,
  cutSlideId,
  exitingSlideId,
  canPaste,
  onSelect,
  onDelete,
  onMove,
  onDuplicate,
  onCopy,
  onCut,
  onPaste,
}: SlideSorterProps) {
  const { t } = useTranslation("slides");
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const active = scrollerRef.current?.querySelector<HTMLElement>(
      `[data-slide-index="${activeIndex}"]`,
    );
    active?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeIndex]);

  return (
    <div
      className="slides-filmstrip flex h-full shrink-0 flex-col border-r border-(--tapiz-card-border) bg-(--tapiz-bg-surface)"
    >
      <div
        ref={scrollerRef}
        className="slides-filmstrip-scroll min-h-0 flex-1 space-y-3 overflow-y-auto overflow-x-hidden overscroll-contain py-3 pr-3 pl-1"
      >
        {slides.map((slide, index) => (
          <div
            key={`${slide.id}-${index}`}
            data-slide-index={index}
            className={`slides-filmstrip-item group relative flex items-start gap-1.5 transition-opacity ${
              exitingSlideId === slide.id ? "slides-filmstrip-item-exit" : ""
            } ${
              cutSlideId === slide.id ? "opacity-45" : "opacity-100"
            }`}
          >
            <span aria-hidden="true" className={`w-5 shrink-0 pt-0.5 text-right text-xs tabular-nums ${index === activeIndex ? "font-bold text-(--tapiz-accent-text)" : "text-txt-3"}`}>
              {index + 1}
            </span>
            <button
              type="button"
              aria-label={t("ribbon.slideOf", { n: index + 1, total: slides.length })}
              aria-current={index === activeIndex}
              onClick={(event) => {
                if ((event.ctrlKey || event.metaKey) && onToggleSelect) {
                  onToggleSelect(slide.id);
                  return;
                }
                onSelect(index);
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onSelect(index);
                setContextMenu({ index, x: event.clientX, y: event.clientY });
              }}
              className={`slides-filmstrip-card block shrink-0 overflow-hidden rounded-md bg-white transition ${
                index === activeIndex ? "is-active" : ""
              } ${
                selectedSlideIds?.includes(slide.id) ? "is-multi-selected" : ""
              }`}
              style={{ width: THUMB_WIDTH, height: DECK_CANVAS_HEIGHT * THUMB_WIDTH / DECK_CANVAS_WIDTH }}
            >
              <SlideThumb slide={slide} width={THUMB_WIDTH} />
            </button>

            {editable ? (
              <div className="absolute top-1 right-1 flex gap-1 opacity-0 transition group-hover:opacity-100">
                {index > 0 ? (
                  <button
                    type="button"
                    title={t("sorter.moveUp")}
                    onClick={() => onMove(index, index - 1)}
                    className="flex h-6 w-6 items-center justify-center rounded bg-ink-200/90 text-txt-3 hover:text-txt-1"
                  >
                    <Icon.ChevronUp size={13} />
                  </button>
                ) : null}
                {index < slides.length - 1 ? (
                  <button
                    type="button"
                    title={t("sorter.moveDown")}
                    onClick={() => onMove(index, index + 1)}
                    className="flex h-6 w-6 items-center justify-center rounded bg-ink-200/90 text-txt-3 hover:text-txt-1"
                  >
                    <Icon.ChevronDown size={13} />
                  </button>
                ) : null}
                <button
                  type="button"
                  title={t("sorter.duplicate")}
                  onClick={() => onDuplicate(index)}
                  className="flex h-6 w-6 items-center justify-center rounded bg-ink-100/95 text-txt-3 shadow-sm hover:text-txt-1"
                >
                  <Icon.Copy size={13} />
                </button>
                {slides.length > 1 ? (
                  <button
                    type="button"
                    title={t("sorter.delete")}
                    onClick={() => onDelete(index)}
                    className="flex h-6 w-6 items-center justify-center rounded bg-ink-200/90 text-txt-3 hover:text-signal-400"
                  >
                    <Icon.Trash size={13} />
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {contextMenu ? (
        <SlideContextMenu
          state={contextMenu}
          editable={editable}
          canPaste={canPaste}
          canDelete={slides.length > 1}
          onClose={() => setContextMenu(null)}
          onCopy={() => onCopy(contextMenu.index)}
          onCut={() => onCut(contextMenu.index)}
          onPaste={() => onPaste(contextMenu.index)}
          onDuplicate={() => onDuplicate(contextMenu.index)}
          onDelete={() => onDelete(contextMenu.index)}
        />
      ) : null}
    </div>
  );
}
