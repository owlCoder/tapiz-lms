import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { Editor } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import * as Icon from "@tapizlabs/ui";
import { ScissorsIcon } from "./editorIcons";
import { useClipboardActions } from "./useClipboardActions";

const MENU_WIDTH = 232;
const MENU_HEIGHT = 326;

export interface DocumentContextMenuState {
  x: number;
  y: number;
}

interface Props {
  editor: Editor;
  state: DocumentContextMenuState;
  editable: boolean;
  onClose: () => void;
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
          ? "text-warn hover:bg-warn/8"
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

export function DocumentContextMenu({ editor, state, editable, onClose }: Props) {
  const { t } = useTranslation("documents");
  const { copySelection, cutSelection, pasteSelection } = useClipboardActions(editor);
  const hasSelection = !editor.state.selection.empty;
  const left = Math.max(8, Math.min(state.x, window.innerWidth - MENU_WIDTH - 8));
  const top = Math.max(8, Math.min(state.y, window.innerHeight - MENU_HEIGHT - 8));

  const selection = editor.state.selection;
  const imageSelection = selection instanceof NodeSelection && selection.node.type.name === "image"
    ? { pos: selection.from, node: selection.node }
    : null;
  const isFloating = !!imageSelection?.node.attrs.floating;

  const toggleImageFloating = () => {
    if (!imageSelection) return;
    if (isFloating) {
      editor.chain().focus().setImageFloating(imageSelection.pos, { floating: false }).run();
      return;
    }
    // Read the node's live on-screen position to seed its initial floating anchor — an inline
    // image has no stored offset of its own, only wherever ProseMirror happened to lay it out.
    const dom = editor.view.nodeDOM(imageSelection.pos) as HTMLElement | null;
    const flowEl = dom?.closest(".tapiz-doc-flow") as HTMLElement | null;
    let flowY = 0;
    let x = 0;
    if (dom && flowEl) {
      const domRect = dom.getBoundingClientRect();
      const flowRect = flowEl.getBoundingClientRect();
      // `.tapiz-doc-flow` has 14mm top padding baked into the page-guide/floating-layer offset
      // convention elsewhere, so subtract the DOM-measured flow origin only (no separate constant
      // needed here since both rects already include real padding).
      flowY = domRect.top - flowRect.top + flowEl.scrollTop;
      x = domRect.left - flowRect.left;
    }
    editor.chain().focus().setImageFloating(imageSelection.pos, { floating: true, flowY, x }).run();
  };

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest("[data-doc-context-menu]")) onClose();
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

  const runAsync = (action: () => Promise<void>) => {
    onClose();
    void action();
  };

  return createPortal(
    <div
      role="menu"
      aria-label={t("editor.contextMenu")}
      data-doc-context-menu
      className="tapiz-doc-context-menu fixed z-[9996] w-[232px] rounded-xl border border-border-hi/70 bg-ink-200/95 p-1.5 shadow-2xl backdrop-blur-xl"
      style={{ left, top }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <MenuItem
        label={t("editor.undo")}
        shortcut="Ctrl+Z"
        icon={<Icon.RotateCcw size={14} />}
        disabled={!editable || !editor.can().undo()}
        autoFocus
        onClick={() => run(() => editor.chain().focus().undo().run())}
      />
      <MenuItem
        label={t("editor.redo")}
        shortcut="Ctrl+Y"
        icon={<Icon.Repeat size={14} />}
        disabled={!editable || !editor.can().redo()}
        onClick={() => run(() => editor.chain().focus().redo().run())}
      />

      <div className="my-1 h-px bg-border/60" />

      <MenuItem
        label={t("editor.cut")}
        shortcut="Ctrl+X"
        icon={<ScissorsIcon size={14} />}
        disabled={!editable || !hasSelection}
        onClick={() => runAsync(cutSelection)}
      />
      <MenuItem
        label={t("editor.copy")}
        shortcut="Ctrl+C"
        icon={<Icon.Copy size={14} />}
        disabled={!hasSelection}
        onClick={() => runAsync(copySelection)}
      />
      <MenuItem
        label={t("editor.paste")}
        shortcut="Ctrl+V"
        icon={<Icon.Clipboard size={14} />}
        disabled={!editable}
        onClick={() => runAsync(pasteSelection)}
      />
      {imageSelection ? (
        <MenuItem
          label={isFloating ? t("editor.attachImage") : t("editor.detachImage")}
          icon={isFloating ? <Icon.AlignLeft size={14} /> : <Icon.Layers size={14} />}
          disabled={!editable}
          onClick={() => run(toggleImageFloating)}
        />
      ) : null}
      <MenuItem
        label={t("actions.delete")}
        shortcut="Del"
        icon={<Icon.Trash size={14} />}
        disabled={!editable || !hasSelection}
        danger
        onClick={() => run(() => editor.chain().focus().deleteSelection().run())}
      />

      <div className="my-1 h-px bg-border/60" />

      <MenuItem
        label={t("editor.selectAll")}
        shortcut="Ctrl+A"
        icon={<Icon.CheckSquare size={14} />}
        onClick={() => run(() => editor.chain().focus().selectAll().run())}
      />
    </div>,
    // Full screen shows only its own element, so a menu on the body would be invisible there.
    document.fullscreenElement ?? document.body,
  );
}
