import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { MenuItem } from "../contextMenu";
import {
  clampMenuPosition,
  useContextMenuDismiss,
  useMenuPortalHost,
  type ContextMenuPoint,
} from "../contextMenuUtils";

const MENU_WIDTH = 224;
const MENU_HEIGHT = 210;

interface ElementContextMenuProps {
  point: ContextMenuPoint;
  /** True when every element in the current selection is locked. */
  locked: boolean;
  /** Number of elements the action applies to, for the group labels. */
  count: number;
  editable: boolean;
  onClose: () => void;
  onToggleLock: () => void;
  onDuplicate: () => void;
  onBringFront: () => void;
  onSendBack: () => void;
  onDelete: () => void;
}

/**
 * Right-click menu for a canvas element.
 *
 * Lock is the reason this menu exists: template shapes ship locked so a stray
 * drag cannot scatter a designed layout, and this is how that is undone (and
 * re-applied once a slide is arranged the way the author wants).
 */
export function ElementContextMenu({
  point,
  locked,
  count,
  editable,
  onClose,
  onToggleLock,
  onDuplicate,
  onBringFront,
  onSendBack,
  onDelete,
}: ElementContextMenuProps) {
  const { t } = useTranslation("slides");
  const { left, top } = clampMenuPosition(point, MENU_WIDTH, MENU_HEIGHT);
  useContextMenuDismiss("data-element-context-menu", onClose);
  const host = useMenuPortalHost();
  if (!host) return null;

  const run = (action: () => void) => {
    action();
    onClose();
  };

  return createPortal(
    <div
      role="menu"
      aria-label={t("canvasMenu.label")}
      data-element-context-menu
      className="slides-context-menu fixed z-9996 w-56 rounded-xl border border-border-hi/70 bg-ink-200/95 p-1.5 shadow-2xl backdrop-blur-xl"
      style={{ left, top }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <MenuItem
        label={locked
          ? t("canvasMenu.unlock", { count })
          : t("canvasMenu.lock", { count })}
        icon={locked ? <Icon.Unlock size={14} /> : <Icon.Lock size={14} />}
        disabled={!editable}
        autoFocus={editable}
        onClick={() => run(onToggleLock)}
      />
      <div className="my-1 h-px bg-border/60" />
      <MenuItem
        label={t("canvasMenu.duplicate")}
        shortcut="Ctrl+D"
        icon={<Icon.Copy size={14} />}
        disabled={!editable || locked}
        onClick={() => run(onDuplicate)}
      />
      <MenuItem
        label={t("canvasMenu.bringFront")}
        icon={<Icon.ChevronsUp size={14} />}
        disabled={!editable || locked}
        onClick={() => run(onBringFront)}
      />
      <MenuItem
        label={t("canvasMenu.sendBack")}
        icon={<Icon.ChevronsDown size={14} />}
        disabled={!editable || locked}
        onClick={() => run(onSendBack)}
      />
      <div className="my-1 h-px bg-border/60" />
      <MenuItem
        label={t("canvasMenu.delete")}
        shortcut="Del"
        icon={<Icon.Trash size={14} />}
        disabled={!editable || locked}
        danger
        onClick={() => run(onDelete)}
      />
    </div>,
    host,
  );
}
