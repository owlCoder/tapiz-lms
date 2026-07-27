import { useEffect, useState } from "react";

/** Anchor point of an open context menu, in viewport coordinates. */
export interface ContextMenuPoint {
  x: number;
  y: number;
}

/**
 * Closes an open context menu on outside press, Escape, resize or scroll.
 * `selectorAttr` is the data attribute marking the menu's own root, so a press
 * inside the menu does not dismiss it before the item's click lands.
 */
export function useContextMenuDismiss(selectorAttr: string, onClose: () => void) {
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest(`[${selectorAttr}]`)) onClose();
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
  }, [selectorAttr, onClose]);
}

/** Keeps a menu of the given size fully inside the viewport. */
export function clampMenuPosition(point: ContextMenuPoint, width: number, height: number) {
  return {
    left: Math.max(8, Math.min(point.x, window.innerWidth - width - 8)),
    top: Math.max(8, Math.min(point.y, window.innerHeight - height - 8)),
  };
}

/**
 * Portal host for a floating menu.
 *
 * While an element is fullscreen the browser renders only that element's
 * subtree, so a menu portalled to `document.body` mounts outside it and is
 * invisible — right-click looked dead in the fullscreen editor. Mounting into
 * the fullscreen element instead keeps the menu on screen, and falls back to
 * `document.body` whenever nothing is fullscreen.
 */
export function useMenuPortalHost(): HTMLElement | null {
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const sync = () => setHost(document.fullscreenElement as HTMLElement | null ?? document.body);
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  return host;
}
