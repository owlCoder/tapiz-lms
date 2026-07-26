import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";

/**
 * Geometry helpers for the slide canvas.
 *
 * Everything the editor stores is in DECK COORDINATES (a fixed 1920x1080 space). The canvas is
 * rendered at whatever size the viewport allows and scaled with a single CSS transform, so a
 * pointer delta measured in screen pixels must be divided by the scale before it is applied to an
 * element. Keeping that conversion in one place is what stops elements from drifting at non-100%
 * zoom.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export const RESIZE_HANDLES: ResizeHandle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

/** Smallest element the editor allows, in deck units — below this handles overlap and become unusable. */
export const MIN_ELEMENT_SIZE = 24;

/** Snap threshold in deck units; a candidate edge within this distance snaps to a guide. */
export const SNAP_THRESHOLD = 8;

export function screenToDeck(delta: number, scale: number): number {
  return scale === 0 ? 0 : delta / scale;
}

export function clampToCanvas(rect: Rect): Rect {
  // Elements may hang off the canvas (a legitimate design move), but not so far they become
  // unreachable — keep at least a quarter of the element inside on each axis.
  const minVisible = MIN_ELEMENT_SIZE;
  return {
    ...rect,
    x: Math.min(Math.max(rect.x, -rect.w + minVisible), DECK_CANVAS_WIDTH - minVisible),
    y: Math.min(Math.max(rect.y, -rect.h + minVisible), DECK_CANVAS_HEIGHT - minVisible),
  };
}

/** Applies a resize handle drag to a rect, keeping the opposite edge/corner anchored. */
export function resizeRect(rect: Rect, handle: ResizeHandle, dx: number, dy: number): Rect {
  let { x, y, w, h } = rect;

  if (handle.includes("w")) {
    const nextW = w - dx;
    if (nextW >= MIN_ELEMENT_SIZE) { x = x + dx; w = nextW; }
  }
  if (handle.includes("e")) {
    w = Math.max(MIN_ELEMENT_SIZE, w + dx);
  }
  if (handle.includes("n")) {
    const nextH = h - dy;
    if (nextH >= MIN_ELEMENT_SIZE) { y = y + dy; h = nextH; }
  }
  if (handle.includes("s")) {
    h = Math.max(MIN_ELEMENT_SIZE, h + dy);
  }

  return { x, y, w, h };
}

export interface Guide {
  axis: "x" | "y";
  /** Position in deck coordinates. */
  at: number;
}

/**
 * Alignment guides for a dragged rect against the canvas centre/edges and its sibling rects.
 * Returns the snapped rect plus the guides that fired, so the canvas can draw them.
 */
export function snapRect(rect: Rect, others: Rect[]): { rect: Rect; guides: Guide[] } {
  const guides: Guide[] = [];
  let { x, y } = rect;

  const xTargets = [0, DECK_CANVAS_WIDTH / 2, DECK_CANVAS_WIDTH];
  const yTargets = [0, DECK_CANVAS_HEIGHT / 2, DECK_CANVAS_HEIGHT];
  for (const o of others) {
    xTargets.push(o.x, o.x + o.w / 2, o.x + o.w);
    yTargets.push(o.y, o.y + o.h / 2, o.y + o.h);
  }

  // Candidate edges of the moving rect: left, centre, right (and top/middle/bottom).
  const xEdges = [x, x + rect.w / 2, x + rect.w];
  const yEdges = [y, y + rect.h / 2, y + rect.h];

  let bestX: { delta: number; at: number } | null = null;
  for (let i = 0; i < xEdges.length; i++) {
    for (const target of xTargets) {
      const delta = target - xEdges[i];
      if (Math.abs(delta) <= SNAP_THRESHOLD && (!bestX || Math.abs(delta) < Math.abs(bestX.delta))) {
        bestX = { delta, at: target };
      }
    }
  }
  let bestY: { delta: number; at: number } | null = null;
  for (let i = 0; i < yEdges.length; i++) {
    for (const target of yTargets) {
      const delta = target - yEdges[i];
      if (Math.abs(delta) <= SNAP_THRESHOLD && (!bestY || Math.abs(delta) < Math.abs(bestY.delta))) {
        bestY = { delta, at: target };
      }
    }
  }

  if (bestX) { x += bestX.delta; guides.push({ axis: "x", at: bestX.at }); }
  if (bestY) { y += bestY.delta; guides.push({ axis: "y", at: bestY.at }); }

  return { rect: { ...rect, x, y }, guides };
}

/** Stable id for new slides/elements. `crypto.randomUUID` is available in all supported browsers. */
export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}
