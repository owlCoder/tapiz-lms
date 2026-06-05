import { useEffect, useState, type RefObject } from "react";

/**
 * Tracks how many A4 "pages" the editor content currently spans and returns the boundary offsets
 * (in px from the top of the measured element) where a page break should be drawn. Recomputes on
 * content mutation (via ResizeObserver) so a new page appears smoothly as the user types past the
 * bottom of the current one.
 */
export function usePageCount(
  ref: RefObject<HTMLElement | null>,
  pageContentPx: number,
): { pages: number } {
  const [contentHeight, setContentHeight] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Measure the inner ProseMirror column (the actual text height), not the padded wrapper, so the
    // page count reflects printable content height only.
    const target = (el.querySelector(".ProseMirror") as HTMLElement | null) ?? el;
    const update = () => setContentHeight(target.scrollHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(target);
    return () => ro.disconnect();
  }, [ref]);

  const pages = Math.max(1, Math.ceil(contentHeight / pageContentPx) || 1);
  return { pages };
}
