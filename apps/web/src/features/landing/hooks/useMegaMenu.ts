import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

const OPEN_DELAY_MS = 120;
const CLOSE_DELAY_MS = 150;

export function useMegaMenu(wrapperRef: RefObject<HTMLDivElement | null>) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);

  const clearTimers = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  }, []);

  const open = useCallback((id: string) => {
    clearTimers();
    setActiveMenu(id);
  }, [clearTimers]);

  const close = useCallback(() => {
    clearTimers();
    setActiveMenu(null);
  }, [clearTimers]);

  const scheduleOpen = useCallback((id: string) => {
    clearTimers();
    openTimer.current = window.setTimeout(() => setActiveMenu(id), OPEN_DELAY_MS);
  }, [clearTimers]);

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimer.current = window.setTimeout(() => setActiveMenu(null), CLOSE_DELAY_MS);
  }, [clearTimers]);

  const toggle = useCallback((id: string) => {
    clearTimers();
    setActiveMenu((current) => (current === id ? null : id));
  }, [clearTimers]);

  const registerTrigger = useCallback((id: string, node: HTMLButtonElement | null) => {
    triggerRefs.current[id] = node;
  }, []);

  useEffect(() => {
    if (!activeMenu) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (wrapperRef.current?.contains(event.target as Node)) return;
      close();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      triggerRefs.current[activeMenu]?.focus();
      close();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeMenu, close, wrapperRef]);

  useEffect(() => clearTimers, [clearTimers]);

  return { activeMenu, registerTrigger, open, close, scheduleOpen, scheduleClose, toggle };
}
