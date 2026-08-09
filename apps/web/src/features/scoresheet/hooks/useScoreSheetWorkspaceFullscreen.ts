import { useCallback, useEffect, useRef, useState } from "react";

function isTextEntryTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable
    || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)
    || Boolean(target.closest("[role='dialog']"));
}

export function useScoreSheetWorkspaceFullscreen() {
  const nativeSupported = typeof document !== "undefined"
    && typeof document.documentElement.requestFullscreen === "function";
  const [nativeActive, setNativeActive] = useState(false);
  const [focusModeActive, setFocusModeActive] = useState(false);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const lockBodyScroll = useCallback(() => {
    document.documentElement.classList.add("scoresheet-workspace-scroll-lock");
  }, []);

  const restoreBodyScroll = useCallback(() => {
    document.documentElement.classList.remove("scoresheet-workspace-scroll-lock");
  }, []);

  const restoreTriggerFocus = useCallback(() => {
    const target = restoreFocusRef.current;
    restoreFocusRef.current = null;
    window.requestAnimationFrame(() => target?.focus());
  }, []);

  const toggle = useCallback(async () => {
    if (nativeSupported) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
        return;
      }
      restoreFocusRef.current = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        restoreFocusRef.current = null;
      }
      return;
    }

    if (focusModeActive) {
      setFocusModeActive(false);
      restoreBodyScroll();
      restoreTriggerFocus();
      return;
    }
    restoreFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    lockBodyScroll();
    setFocusModeActive(true);
  }, [focusModeActive, lockBodyScroll, nativeSupported, restoreBodyScroll, restoreTriggerFocus]);

  useEffect(() => {
    if (!nativeSupported) return;
    const sync = () => {
      const active = document.fullscreenElement === document.documentElement;
      setNativeActive(active);
      if (active) lockBodyScroll();
      else {
        restoreBodyScroll();
        restoreTriggerFocus();
      }
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [lockBodyScroll, nativeSupported, restoreBodyScroll, restoreTriggerFocus]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTextEntryTarget(event.target)) return;
      if (!nativeSupported && focusModeActive && event.key === "Escape") {
        event.preventDefault();
        void toggle();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "f") {
        event.preventDefault();
        void toggle();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [focusModeActive, nativeSupported, toggle]);

  useEffect(() => () => {
    restoreBodyScroll();
    if (document.fullscreenElement === document.documentElement) {
      void document.exitFullscreen().catch(() => {});
    }
  }, [restoreBodyScroll]);

  return {
    isActive: nativeActive || focusModeActive,
    isNativeFullscreen: nativeActive,
    isNativeSupported: nativeSupported,
    toggle,
  };
}
