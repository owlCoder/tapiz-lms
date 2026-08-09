import { useCallback, useEffect, useRef, useState } from "react";
import {
  fullscreenMotionClass,
  useTapizFullscreen,
  waitForFullscreenExitMotion,
  type FullscreenMotionPhase,
} from "../../../shared/hooks/useTapizFullscreen";

function isTextEntryTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable
    || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)
    || Boolean(target.closest("[role='dialog']"));
}

export function useScoreSheetWorkspaceFullscreen() {
  const nativeSupported = typeof document !== "undefined"
    && typeof document.documentElement.requestFullscreen === "function";
  const [focusModeActive, setFocusModeActive] = useState(false);
  const [focusPhase, setFocusPhase] = useState<FullscreenMotionPhase>("idle");
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const focusPhaseTimerRef = useRef<number | null>(null);
  const nativeWasActiveRef = useRef(false);
  const fullscreenTargetRef = useRef<HTMLElement | null>(
    typeof document !== "undefined" ? document.documentElement : null,
  );
  const native = useTapizFullscreen(fullscreenTargetRef);

  const runFocusPhase = useCallback((phase: FullscreenMotionPhase, duration: number) => {
    if (focusPhaseTimerRef.current !== null) window.clearTimeout(focusPhaseTimerRef.current);
    setFocusPhase(phase);
    focusPhaseTimerRef.current = window.setTimeout(() => {
      focusPhaseTimerRef.current = null;
      setFocusPhase("idle");
    }, duration);
  }, []);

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
      if (!document.fullscreenElement) {
        restoreFocusRef.current = document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      }
      await native.toggle();
      return;
    }

    if (focusModeActive) {
      runFocusPhase("exit", 110);
      await waitForFullscreenExitMotion();
      setFocusModeActive(false);
      restoreBodyScroll();
      restoreTriggerFocus();
      runFocusPhase("restore", 160);
      return;
    }
    restoreFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    lockBodyScroll();
    setFocusModeActive(true);
    runFocusPhase("enter", 180);
  }, [focusModeActive, lockBodyScroll, native, nativeSupported, restoreBodyScroll, restoreTriggerFocus, runFocusPhase]);

  useEffect(() => {
    if (!nativeSupported) return;
    if (native.isFullscreen) {
      nativeWasActiveRef.current = true;
      lockBodyScroll();
    } else if (nativeWasActiveRef.current) {
      nativeWasActiveRef.current = false;
      restoreBodyScroll();
      restoreTriggerFocus();
    }
  }, [lockBodyScroll, native.isFullscreen, nativeSupported, restoreBodyScroll, restoreTriggerFocus]);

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
    if (focusPhaseTimerRef.current !== null) window.clearTimeout(focusPhaseTimerRef.current);
    restoreBodyScroll();
  }, [restoreBodyScroll]);

  return {
    isActive: native.isFullscreen || focusModeActive,
    isNativeFullscreen: native.isFullscreen,
    isNativeSupported: nativeSupported,
    transitionClassName: nativeSupported
      ? native.transitionClassName
      : fullscreenMotionClass(focusPhase),
    toggle,
  };
}
