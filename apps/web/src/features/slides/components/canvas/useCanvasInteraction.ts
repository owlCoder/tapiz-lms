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
  /** Full selection; when it holds more than one id, moving drags the group. */
  selectedIds?: string[];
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
  slide, selectedId, selectedIds, editable, scale, onChange, onCommit,
}: UseCanvasInteractionArgs) {
  const dragRef = useRef<DragMode | null>(null);
  /* Start positions of the non-primary elements in a group drag, captured on
     pointer-down so every frame stays an absolute offset from the origin
     rather than accumulating rounding drift. */
  const groupOriginRef = useRef<{ id: string; x: number; y: number }[]>([]);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [dragging, setDragging] = useState(false);

  const selected = slide?.elements.find((e) => e.id === selectedId) ?? null;
  const groupIds = selectedIds && selectedIds.length > 1 ? selectedIds : null;

  // Snapping ignores every element being dragged, not just the primary one.
  const otherRects = useCallback((): Rect[] => {
    const moving = new Set(groupIds ?? (selectedId ? [selectedId] : []));
    return (slide?.elements ?? [])
      .filter((e) => !moving.has(e.id))
      .map((e) => ({ x: e.x, y: e.y, w: e.w, h: e.h }));
  }, [slide, selectedId, groupIds]);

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
    groupOriginRef.current = groupIds
      ? (slide?.elements ?? [])
        .filter((el) => groupIds.includes(el.id) && el.id !== selected.id && !el.locked)
        .map((el) => ({ id: el.id, x: el.x, y: el.y }))
      : [];
    setDragging(true);
  }, [editable, selected, groupIds, slide]);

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
      // The rest of the group follows the primary element's *effective* delta,
      // so snapping and canvas clamping apply once and the group stays rigid.
      if (groupOriginRef.current.length) {
        const appliedDx = safe.x - drag.origin.x;
        const appliedDy = safe.y - drag.origin.y;
        for (const item of groupOriginRef.current) {
          onChange(item.id, { x: item.x + appliedDx, y: item.y + appliedDy });
        }
      }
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
    groupOriginRef.current = [];
    setGuides([]);
    setDragging(false);
    onCommit();
  }, [onCommit]);

  return { beginMove, beginResize, beginRotate, onPointerMove, onPointerUp, guides, dragging };
}
