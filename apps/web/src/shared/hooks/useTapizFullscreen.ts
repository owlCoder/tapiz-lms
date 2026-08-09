import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export type FullscreenMotionPhase = "idle" | "enter" | "exit" | "restore";

const ENTER_MS = 180;
const EXIT_MS = 110;
const RESTORE_MS = 160;

function reducedMotion() {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function delay(ms: number) {
  if (reducedMotion()) return Promise.resolve();
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

export function waitForFullscreenExitMotion() {
  return delay(EXIT_MS);
}

export function fullscreenMotionClass(phase: FullscreenMotionPhase) {
  return phase === "idle" ? "tapiz-fullscreen-motion" : `tapiz-fullscreen-motion tapiz-fullscreen-motion--${phase}`;
}

export function useTapizFullscreen(targetRef: RefObject<HTMLElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [phase, setPhase] = useState<FullscreenMotionPhase>("idle");
  const phaseTimerRef = useRef<number | null>(null);
  const ownedFullscreenRef = useRef(false);
  const transitionPendingRef = useRef(false);

  const runPhase = useCallback((next: FullscreenMotionPhase, duration: number) => {
    if (phaseTimerRef.current !== null) window.clearTimeout(phaseTimerRef.current);
    if (reducedMotion()) {
      setPhase("idle");
      return;
    }
    setPhase(next);
    phaseTimerRef.current = window.setTimeout(() => {
      phaseTimerRef.current = null;
      setPhase("idle");
    }, duration);
  }, []);

  const toggle = useCallback(async () => {
    if (transitionPendingRef.current) return;
    const target = targetRef.current;
    if (!target || typeof target.requestFullscreen !== "function") return;

    if (document.fullscreenElement) {
      transitionPendingRef.current = true;
      if (document.fullscreenElement === target) {
        runPhase("exit", EXIT_MS);
        await delay(EXIT_MS);
      }
      await document.exitFullscreen().catch(() => {});
      transitionPendingRef.current = false;
      return;
    }

    // Must remain directly inside the user gesture; delaying this call can make
    // browsers reject fullscreen permission.
    await target.requestFullscreen().catch(() => {});
  }, [runPhase, targetRef]);

  useEffect(() => {
    const sync = () => {
      const active = document.fullscreenElement === targetRef.current;
      setIsFullscreen(active);
      if (active) {
        ownedFullscreenRef.current = true;
        runPhase("enter", ENTER_MS);
      } else if (ownedFullscreenRef.current) {
        ownedFullscreenRef.current = false;
        runPhase("restore", RESTORE_MS);
      }
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [runPhase, targetRef]);

  useEffect(() => () => {
    if (phaseTimerRef.current !== null) window.clearTimeout(phaseTimerRef.current);
    if (document.fullscreenElement === targetRef.current) {
      void document.exitFullscreen().catch(() => {});
    }
  }, [targetRef]);

  return {
    isFullscreen,
    phase,
    transitionClassName: fullscreenMotionClass(phase),
    toggle,
  };
}
