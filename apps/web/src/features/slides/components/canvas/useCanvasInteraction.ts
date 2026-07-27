import { useCallback, useRef, useState } from "react";
import type { Slide, SlideElement } from "../../models";
import {
  clampToCanvas, rectFromPoints, rectsIntersect, resizeRect, screenToDeck, snapRect,
  type Guide, type Rect, type ResizeHandle,
} from "../../models/geometry";

/*
 * Every element-targeting drag carries its own `id`. Reading the target from
 * `selectedId` instead would be a render behind on the first click of a newly
 * selected element, which dragged the previously selected one.
 */
type DragMode =
  | { kind: "move"; id: string; startX: number; startY: number; origin: Rect }
  | { kind: "resize"; id: string; handle: ResizeHandle; startX: number; startY: number; origin: Rect }
  | { kind: "rotate"; id: string; centerX: number; centerY: number; startAngle: number; origin: number }
  /* Rubber-band selection. `additive` keeps the pre-drag selection as a base, so
     Shift/Ctrl+marquee extends rather than replaces it. */
  | {
    kind: "marquee";
    startX: number;
    startY: number;
    additive: boolean;
    baseIds: string[];
  };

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
  /** Replaces the whole element selection — used by the marquee. */
  onSelectMany?: (ids: string[]) => void;
  /**
   * Called when a move/resize/rotate begins and ends. The editor collapses
   * everything in between into one undo step; without it, each pointer-move
   * frame became its own history entry.
   */
  onGestureStart?: () => void;
  onGestureEnd?: () => void;
}

/**
 * Pointer handling for move/resize/rotate on the selected element.
 *
 * Uses pointer capture on the canvas element so a fast drag that leaves the element (or the
 * window) keeps tracking — without capture, the element "sticks" when the cursor outruns it.
 * All deltas are converted from screen pixels to deck units via `scale` before being applied.
 */
export function useCanvasInteraction({
  slide, selectedId, selectedIds, editable, scale, onChange, onCommit, onSelectMany,
  onGestureStart, onGestureEnd,
}: UseCanvasInteractionArgs) {
  const dragRef = useRef<DragMode | null>(null);
  /* Start positions of the non-primary elements in a group drag, captured on
     pointer-down so every frame stays an absolute offset from the origin
     rather than accumulating rounding drift. */
  const groupOriginRef = useRef<{ id: string; x: number; y: number }[]>([]);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [dragging, setDragging] = useState(false);
  /* The live rubber-band rect in deck units, or null when not marquee-dragging.
     Kept in state (not just a ref) because the canvas draws it. */
  const [marquee, setMarquee] = useState<Rect | null>(null);
  /* Whether the current marquee ever left its start point. A press that never
     moves is a click, and must still select the element underneath. */
  const movedRef = useRef(false);

  const selected = slide?.elements.find((e) => e.id === selectedId) ?? null;
  /* Ids being dragged in the current gesture, captured at pointer-down. Snapping
     reads this rather than `groupIds` so it stays right even when the callback
     that started the drag was created on an earlier render. */
  const movingIdsRef = useRef<string[]>([]);

  // Snapping ignores every element being dragged, not just the primary one.
  const otherRects = useCallback((): Rect[] => {
    const moving = new Set(movingIdsRef.current);
    return (slide?.elements ?? [])
      .filter((e) => !moving.has(e.id))
      .map((e) => ({ x: e.x, y: e.y, w: e.w, h: e.h }));
  }, [slide]);

  /**
   * Starts a move drag.
   *
   * `target` and `groupTargets` are passed in rather than read from `selected` /
   * `selectedIds`: the caller has just called `onSelect(id)` in the same handler,
   * so this render's values are still the *previous* ones, and this callback may
   * itself have been created on an earlier render. A first click on a new element
   * would otherwise drag the wrong one, and pressing a co-selected element saw an
   * empty group and dragged it alone instead of moving the whole selection.
   */
  const beginMove = useCallback((
    e: React.PointerEvent,
    target?: SlideElement,
    groupTargets?: SlideElement[],
  ) => {
    const element = target ?? selected;
    // A locked element is selectable but never draggable, whether it was reached
    // by a direct click or as the primary of a multi-selection.
    if (!editable || !element || element.locked) return;
    e.stopPropagation();
    /*
     * Capture on currentTarget (the element's own box), never e.target: for a
     * line, e.target is the invisible SVG hit-area overlay, which carries no
     * move/up handlers, so capturing there silently swallowed the whole drag.
     */
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      kind: "move",
      id: element.id,
      startX: e.clientX,
      startY: e.clientY,
      origin: { x: element.x, y: element.y, w: element.w, h: element.h },
    };
    groupOriginRef.current = (groupTargets ?? [])
      .filter((el) => el.id !== element.id && !el.locked)
      .map((el) => ({ id: el.id, x: el.x, y: el.y }));
    movingIdsRef.current = [element.id, ...groupOriginRef.current.map((g) => g.id)];
    onGestureStart?.();
    setDragging(true);
  }, [editable, selected, onGestureStart]);

  const beginResize = useCallback((handle: ResizeHandle) => (e: React.PointerEvent) => {
    if (!editable || !selected) return;
    e.stopPropagation();
    /* Capture on the element box, not the handle itself: only the box carries
       move/up handlers, and capturing on a bare handle swallowed the gesture. */
    (e.currentTarget as HTMLElement)
      .closest<HTMLElement>("[data-element-box]")
      ?.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      kind: "resize",
      id: selected.id,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      origin: { x: selected.x, y: selected.y, w: selected.w, h: selected.h },
    };
    // Resize and rotate act on the primary alone, never on the whole selection.
    movingIdsRef.current = [selected.id];
    onGestureStart?.();
    setDragging(true);
  }, [editable, selected, onGestureStart]);

  const beginRotate = useCallback((e: React.PointerEvent) => {
    if (!editable || !selected) return;
    e.stopPropagation();
    /* Capture on the element box, not the handle itself: only the box carries
       move/up handlers, and capturing on a bare handle swallowed the gesture. */
    (e.currentTarget as HTMLElement)
      .closest<HTMLElement>("[data-element-box]")
      ?.setPointerCapture?.(e.pointerId);
    // Rotation is measured against the element's on-screen centre, so the handle tracks the cursor
    // regardless of the current canvas scale.
    const box = (e.currentTarget as HTMLElement).closest("[data-element-box]")?.getBoundingClientRect();
    if (!box) return;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    dragRef.current = {
      kind: "rotate",
      id: selected.id,
      centerX: cx,
      centerY: cy,
      startAngle: Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI),
      origin: selected.rotation,
    };
    movingIdsRef.current = [selected.id];
    onGestureStart?.();
    setDragging(true);
  }, [editable, selected, onGestureStart]);

  /**
   * Rubber-band select, started from empty canvas. `deckPointFromEvent` converts
   * the pointer into deck units against the slide's own box, so the band tracks
   * the cursor exactly at any zoom and scroll offset.
   */
  const beginMarquee = useCallback((e: React.PointerEvent, point: { x: number; y: number }) => {
    if (!editable) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    dragRef.current = {
      kind: "marquee",
      startX: point.x,
      startY: point.y,
      additive,
      baseIds: additive ? [...(selectedIds ?? [])] : [],
    };
    /* No band yet: it is published by `onMarqueeMove` once the press has moved
       far enough to be a drag, so a plain click draws nothing. */
    movedRef.current = false;
    movingIdsRef.current = [];
    setDragging(true);
  }, [editable, selectedIds]);

  /**
   * Marquee tracking. Split from `onPointerMove` because it is bound on the
   * slide surface with the raw event, and needs the deck-space pointer position
   * rather than a screen delta.
   */
  const onMarqueeMove = useCallback((point: { x: number; y: number }) => {
    const drag = dragRef.current;
    if (drag?.kind !== "marquee") return;
    const band = rectFromPoints(drag.startX, drag.startY, point.x, point.y);
    // A few deck units of slop, so a shaky click is not mistaken for a drag.
    if (band.w > 3 || band.h > 3) movedRef.current = true;
    /* Below the slop threshold this is still a click: publish no band (so none
       is drawn) and leave the selection alone for the click handler to act on. */
    if (!movedRef.current) return;
    setMarquee(band);
    /* Locked elements are included: they select like anything else, they just
       will not move, and excluding them made a sweep silently skip the template
       decoration the user could plainly see inside the band. */
    const hits = (slide?.elements ?? [])
      .filter((el) => rectsIntersect(band, { x: el.x, y: el.y, w: el.w, h: el.h }))
      .map((el) => el.id);
    const merged = drag.additive
      ? [...drag.baseIds, ...hits.filter((id) => !drag.baseIds.includes(id))]
      : hits;
    onSelectMany?.(merged);
  }, [slide, onSelectMany]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const drag = dragRef.current;
    // The marquee is driven by `onMarqueeMove`, and runs with no element selected.
    if (!drag || drag.kind === "marquee") return;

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
      onChange(drag.id, { x: safe.x, y: safe.y });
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
      onChange(drag.id, next);
      return;
    }

    const angle = Math.atan2(e.clientY - drag.centerY, e.clientX - drag.centerX) * (180 / Math.PI);
    let rotation = drag.origin + (angle - drag.startAngle);
    // Shift snaps to 15° increments.
    if (e.shiftKey) rotation = Math.round(rotation / 15) * 15;
    rotation = ((rotation % 360) + 360) % 360;
    onChange(drag.id, { rotation: Math.round(rotation) });
  }, [scale, onChange, otherRects]);

  const onPointerUp = useCallback(() => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    groupOriginRef.current = [];
    movingIdsRef.current = [];
    setGuides([]);
    setDragging(false);
    setMarquee(null);
    // A marquee only changed the selection, never the deck, so committing would
    // push an empty entry onto the undo stack and mark the draft dirty.
    if (drag.kind !== "marquee") {
      onCommit();
      /* Closed after the commit: the gesture must still be open while the last
         frame is written, or that frame would start a second undo entry. */
      onGestureEnd?.();
    }
  }, [onCommit, onGestureEnd]);

  return {
    beginMove, beginResize, beginRotate, beginMarquee,
    onMarqueeMove, onPointerMove, onPointerUp,
    guides, dragging,
    /* Set only once the press has travelled far enough to count as a drag, so a
       plain click never flashes a zero-size band (see `onMarqueeMove`). */
    marquee,
    /** True while the current gesture is a real marquee drag, not a click. */
    marqueeMoved: () => movedRef.current,
  };
}
