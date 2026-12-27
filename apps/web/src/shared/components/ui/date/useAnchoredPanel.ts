import { useEffect, useState, type CSSProperties, type RefObject } from "react";

const GAP = 6;
const EDGE = 8;
const PHONE = 640;

/** Places a fixed panel under (or over) its trigger and keeps it inside the visible viewport. */
export function useAnchoredPanel(
  open: boolean,
  triggerRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties | null>(null);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      if (!trigger || !panel) return;
      const rect = trigger.getBoundingClientRect();
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const viewportWidth = window.visualViewport?.width ?? window.innerWidth;
      // A phone gets the panel as a sheet along the bottom, where the thumb is.
      if (viewportWidth < PHONE) {
        setStyle({ left: EDGE, right: EDGE, bottom: EDGE, width: "auto", maxHeight: viewportHeight - 2 * EDGE });
        return;
      }
      const height = panel.scrollHeight;
      const below = rect.bottom + GAP;
      const above = rect.top - GAP - height;
      const fitsBelow = below + height <= viewportHeight - EDGE;
      const top = fitsBelow ? below : above >= EDGE ? above : Math.max(EDGE, viewportHeight - height - EDGE);
      setStyle({
        top,
        left: Math.max(EDGE, Math.min(rect.left, viewportWidth - panel.offsetWidth - EDGE)),
        maxHeight: viewportHeight - 2 * EDGE,
      });
    };
    const frame = window.requestAnimationFrame(place);
    // The time section appears once a day is picked, which makes the panel taller.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    if (panelRef.current) observer?.observe(panelRef.current);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      // The next opening starts unmeasured again.
      setStyle(null);
    };
  }, [open, panelRef, triggerRef]);

  // Parked off-screen until measured, so it stays reachable for assistive tech.
  return style ?? { top: -9999, left: -9999 };
}
