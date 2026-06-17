import { useEffect, useRef, useState, type ReactNode } from "react";

// Keep enter/exit in sync with the design-system SidePanel transition.
const TRANSITION_MS = 240;

interface DeferredPanelProps<T> {
  /** The current selection. When non-null the panel opens; when null it animates out. */
  value: T | null;
  /** Renders the panel. `open` drives the SidePanel `isOpen` (slide animation); `value`
   *  is the retained selection so the panel keeps its content while animating closed. */
  children: (value: T, open: boolean) => ReactNode;
}

/**
 * Bridges the common `{cond && <SidePanel isOpen .../>}` anti-pattern (which unmounts
 * instantly and skips the exit animation) into a mounted-through-exit panel. The wrapper
 * retains the last non-null `value` and keeps rendering it (with `open=false`) for one
 * transition after `value` becomes null, so the SidePanel can slide out before unmounting.
 */
export function DeferredPanel<T>({ value, children }: DeferredPanelProps<T>) {
  const [retained, setRetained] = useState<T | null>(value);
  const [open, setOpen] = useState(value !== null);
  const timeoutRef = useRef<number | null>(null);

  // Sync open/retained state during render (the React-recommended pattern, avoids
  // setState-in-effect cascading renders). Opening is immediate; closing is deferred
  // to the effect below so the exit transition can play.
  if (value !== null) {
    if (retained !== value) setRetained(value);
    if (!open) setOpen(true);
  } else if (open) {
    setOpen(false);
  }

  useEffect(() => {
    if (value !== null) {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      return;
    }
    // value cleared → unmount the retained content after the exit transition.
    timeoutRef.current = window.setTimeout(() => {
      setRetained(null);
      timeoutRef.current = null;
    }, TRANSITION_MS);
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [value]);

  if (retained === null) return null;
  return <>{children(retained, open)}</>;
}
