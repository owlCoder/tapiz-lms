import { useCallback, useRef, useState } from "react";
import type { Slide, SlideElement } from "../../models";
import {
  clampToCanvas, resizeRect, screenToDeck, snapRect,
  type Guide, type Rect, type ResizeHandle,
} from "../../models/geometry";

type DragMode =
  | { kind: "move"; startX: number; startY: number; origin: Rect }
  | { kind: "resize"; handle: ResizeHandle; startX: number; startY: number; origin: Rect }
  | { kind: "rotate"; centerX: number; centerY: number; startAngle: number; origin: number };

interface UseCanvasInteractionArgs {
  slide: Slide | null;
  selectedId: string | null;
  editable: boolean;
  /** Screen-pixels-per-deck-unit; pointer deltas are divided by this. */
  scale: number;
  onChange: (elementId: string, patch: Partial<SlideElement>) => void;
  onCommit: () => void;
}

/**
 * Pointer handling for move/resize/rotate on the selected element.
 *
 * Uses pointer capture on the canvas element so a fast drag that leaves the element (or the
 * window) keeps tracking — without capture, the element "sticks" when the cursor outruns it.
 * All deltas are converted from screen pixels to deck units via `scale` before being applied.
 */
export function useCanvasInteraction({
  slide, selectedId, editable, scale, onChange, onCommit,
}: UseCanvasInteractionArgs) {
  const dragRef = useRef<DragMode | null>(null);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [dragging, setDragging] = useState(false);

  const selected = slide?.elements.find((e) => e.id === selectedId) ?? null;

  const otherRects = useCallback((): Rect[] =>
    (slide?.elements ?? [])
      .filter((e) => e.id !== selectedId)
      .map((e) => ({ x: e.x, y: e.y, w: e.w, h: e.h })),
  [slide, selectedId]);

  const beginMove = useCallback((e: React.PointerEvent) => {
    if (!editable || !selected) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      kind: "move",
      startX: e.clientX,
      startY: e.clientY,
      origin: { x: selected.x, y: selected.y, w: selected.w, h: selected.h },
    };
    setDragging(true);
  }, [editable, selected]);

  const beginResize = useCallback((handle: ResizeHandle) => (e: React.PointerEvent) => {
    if (!editable || !selected) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      kind: "resize",
      handle,
      startX: e.clientX,
      startY: e.clientY,
      origin: { x: selected.x, y: selected.y, w: selected.w, h: selected.h },
    };
    setDragging(true);
  }, [editable, selected]);

  const beginRotate = useCallback((e: React.PointerEvent) => {
    if (!editable || !selected) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    // Rotation is measured against the element's on-screen centre, so the handle tracks the cursor
    // regardless of the current canvas scale.
    const box = (e.currentTarget as HTMLElement).closest("[data-element-box]")?.getBoundingClientRect();
    if (!box) return;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    dragRef.current = {
      kind: "rotate",
      centerX: cx,
      centerY: cy,
      startAngle: Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI),
      origin: selected.rotation,
    };
    setDragging(true);
  }, [editable, selected]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || !selected) return;

    if (drag.kind === "move") {
      const dx = screenToDeck(e.clientX - drag.startX, scale);
      const dy = screenToDeck(e.clientY - drag.startY, scale);
      const moved = { ...drag.origin, x: drag.origin.x + dx, y: drag.origin.y + dy };
      // Alt disables snapping, matching the convention in most canvas editors.
      const { rect, guides: fired } = e.altKey
        ? { rect: moved, guides: [] as Guide[] }
        : snapRect(moved, otherRects());
      const safe = clampToCanvas(rect);
      setGuides(fired);
      onChange(selected.id, { x: safe.x, y: safe.y });
      return;
    }

    if (drag.kind === "resize") {
      const dx = screenToDeck(e.clientX - drag.startX, scale);
      const dy = screenToDeck(e.clientY - drag.startY, scale);
      const next = resizeRect(drag.origin, drag.handle, dx, dy);
      onChange(selected.id, next);
      return;
    }

    const angle = Math.atan2(e.clientY - drag.centerY, e.clientX - drag.centerX) * (180 / Math.PI);
    let rotation = drag.origin + (angle - drag.startAngle);
    // Shift snaps to 15° increments.
    if (e.shiftKey) rotation = Math.round(rotation / 15) * 15;
    rotation = ((rotation % 360) + 360) % 360;
    onChange(selected.id, { rotation: Math.round(rotation) });
  }, [selected, scale, onChange, otherRects]);

  const onPointerUp = useCallback(() => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setGuides([]);
    setDragging(false);
    onCommit();
  }, [onCommit]);

  return { beginMove, beginResize, beginRotate, onPointerMove, onPointerUp, guides, dragging };
}
