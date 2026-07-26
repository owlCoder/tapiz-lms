import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";
import type { Slide } from "../models";
import { SlideElementView } from "./canvas/SlideElementView";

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
  onAdd: () => void;
  onDelete: (index: number) => void;
  onMove: (from: number, to: number) => void;
  onDuplicate: (index: number) => void;
  onCopy: (index: number) => void;
  onCut: (index: number) => void;
  onPaste: (index: number) => void;
}

const THUMB_WIDTH = 184;
const THUMB_SCALE = THUMB_WIDTH / DECK_CANVAS_WIDTH;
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

function MenuItem({
  label,
  shortcut,
  icon,
  disabled,
  danger,
  autoFocus,
  onClick,
}: {
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
  disabled?: boolean;
  danger?: boolean;
  autoFocus?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      autoFocus={autoFocus}
      onClick={onClick}
      className={`flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-xs transition-colors disabled:pointer-events-none disabled:opacity-35 ${
        danger
          ? "text-signal-400 hover:bg-signal-400/8"
          : "text-txt-2 hover:bg-ink-300 hover:text-txt-1"
      }`}
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">{icon}</span>
      <span className="flex-1">{label}</span>
      {shortcut ? (
        <kbd className="rounded border border-border/60 bg-ink-300/70 px-1.5 py-0.5 font-mono text-3xs text-txt-4">
          {shortcut}
        </kbd>
      ) : null}
    </button>
  );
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
  const left = Math.max(8, Math.min(state.x, window.innerWidth - MENU_WIDTH - 8));
  const top = Math.max(8, Math.min(state.y, window.innerHeight - MENU_HEIGHT - 8));

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest("[data-slide-context-menu]")) onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const close = () => onClose();
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [onClose]);

  const run = (action: () => void) => {
    action();
    onClose();
  };

  return createPortal(
    <div
      role="menu"
      aria-label={t("sorter.menuLabel")}
      data-slide-context-menu
      className="slides-context-menu fixed z-[9996] w-56 rounded-xl border border-border-hi/70 bg-ink-200/95 p-1.5 shadow-2xl backdrop-blur-xl"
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
    document.body,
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
  onAdd,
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
      className="flex h-full shrink-0 flex-col border-r border-border/60 bg-ink-200/45"
      style={{ width: 220, minWidth: 220, maxWidth: 220 }}
    >
      <div className="flex items-center justify-between px-4 py-2.5">
        <span className="text-2xs font-semibold uppercase tracking-[0.12em] text-txt-4">
          {t("sorter.count", { count: slides.length })}
        </span>
        {editable ? (
          <button
            type="button"
            onClick={onAdd}
            title={t("sorter.add")}
            className="flex h-7 items-center gap-1 rounded-lg border border-border/60 bg-ink-100 px-2 text-2xs font-semibold text-txt-2 hover:border-border-hi hover:text-txt-1"
          >
            <Icon.Plus size={13} />
            {t("sorter.new")}
          </button>
        ) : null}
      </div>

      <div
        ref={scrollerRef}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overflow-x-hidden overscroll-contain px-4 pb-3"
      >
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            data-slide-index={index}
            className={`slides-filmstrip-item group relative transition-opacity ${
              exitingSlideId === slide.id ? "slides-filmstrip-item-exit" : ""
            } ${
              cutSlideId === slide.id ? "opacity-45" : "opacity-100"
            }`}
          >
            <button
              type="button"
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
              className={`slides-filmstrip-card mx-0.5 block overflow-hidden rounded-[10px] bg-white shadow-sm transition ${
                index === activeIndex
                  ? "is-active"
                  : "hover:-translate-y-0.5"
              } ${
                selectedSlideIds?.includes(slide.id) ? "is-multi-selected" : ""
              }`}
              style={{ width: THUMB_WIDTH, height: DECK_CANVAS_HEIGHT * THUMB_SCALE }}
            >
              <div
                className="relative origin-top-left"
                style={{
                  width: DECK_CANVAS_WIDTH,
                  height: DECK_CANVAS_HEIGHT,
                  transform: `scale(${THUMB_SCALE})`,
                  background: slide.background?.type === "color" ? slide.background.color : "#ffffff",
                  pointerEvents: "none",
                }}
              >
                {[...slide.elements].sort((a, b) => a.z - b.z).map((el) => (
                  <div
                    key={el.id}
                    className="absolute"
                    style={{
                      left: el.x, top: el.y, width: el.w, height: el.h,
                      transform: `rotate(${el.rotation}deg)`,
                      opacity: el.opacity ?? 1,
                    }}
                  >
                    <SlideElementView element={el} />
                  </div>
                ))}
              </div>
            </button>

            <span className="pointer-events-none absolute left-2 top-2 z-[2] flex h-5 min-w-5 items-center justify-center rounded-full border border-border bg-ink-100/95 px-1 text-3xs font-semibold text-txt-2 shadow-sm backdrop-blur">
              {index + 1}
            </span>

            {editable ? (
              <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition group-hover:opacity-100">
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
