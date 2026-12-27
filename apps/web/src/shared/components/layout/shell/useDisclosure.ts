import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

/**
 * A button that shows a panel of links. It closes on Escape (returning focus to the button), on a
 * click outside and on navigation.
 */
export function useDisclosure<T extends HTMLElement = HTMLDivElement>() {
  // Remembers where the panel was opened, so navigating away closes it without an effect.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const rootRef = useRef<T>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const open = openedAt === pathname;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenedAt(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenedAt(null);
      buttonRef.current?.focus();
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = useCallback(() => setOpenedAt((value) => (value === pathname ? null : pathname)), [pathname]);
  const close = useCallback(() => setOpenedAt(null), []);

  return { open, toggle, close, rootRef, buttonRef };
}
