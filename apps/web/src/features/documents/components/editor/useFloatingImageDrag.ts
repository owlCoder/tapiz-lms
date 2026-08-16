import { useCallback, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { resolveFloatingImagePosition, toFlowY } from "./floatingImageLayout";

export interface FloatingImageDragState {
  pos: number;
  x: number;
  topWithinPage: number;
  page: number;
}

interface Args {
  editor: Editor;
  pageGuideTops: number[];
  contentPx: number;
  /** Content-box width in px, for clamping horizontal drag to the page's usable area. */
  pageContentWidthPx: number;
}

/**
 * Pointer-driven drag for a floating image. Not native HTML5 drag-and-drop: DnD gives no continuous
 * visual feedback during the drag and behaves poorly next to a contenteditable region, so this uses
 * plain pointer events with `setPointerCapture` instead, updating local state at 60fps and only
 * committing to the Tiptap doc (a single transaction) on release.
 */
export function useFloatingImageDrag({ editor, pageGuideTops, contentPx, pageContentWidthPx }: Args) {
  const [dragState, setDragState] = useState<FloatingImageDragState | null>(null);
  const startRef = useRef<{ pointerX: number; pointerY: number; x: number; topWithinPage: number; page: number; width: number; height: number } | null>(null);

  const onPointerDown = useCallback((
    event: React.PointerEvent<HTMLImageElement>,
    pos: number,
    flowY: number,
    x: number,
    imageWidthPx: number,
    imageHeightPx: number,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    const { page, topWithinPage } = resolveFloatingImagePosition(flowY, pageGuideTops, contentPx);
    startRef.current = { pointerX: event.clientX, pointerY: event.clientY, x, topWithinPage, page, width: imageWidthPx, height: imageHeightPx };
    setDragState({ pos, x, topWithinPage, page });
  }, [pageGuideTops, contentPx]);

  const onPointerMove = useCallback((event: React.PointerEvent<HTMLImageElement>) => {
    const start = startRef.current;
    if (!start || !dragState) return;
    const dx = event.clientX - start.pointerX;
    const dy = event.clientY - start.pointerY;
    const maxX = Math.max(0, pageContentWidthPx - start.width);
    const maxTop = Math.max(0, contentPx - start.height);
    // Clamped to the image's page at drag-start — cannot be dragged into a neighboring page's
    // content box, per the "free position within a single page" requirement.
    const nextX = Math.min(Math.max(start.x + dx, 0), maxX);
    const nextTop = Math.min(Math.max(start.topWithinPage + dy, 0), maxTop);
    setDragState({ pos: dragState.pos, x: nextX, topWithinPage: nextTop, page: start.page });
  }, [dragState, pageContentWidthPx, contentPx]);

  const onPointerUp = useCallback((event: React.PointerEvent<HTMLImageElement>) => {
    const start = startRef.current;
    if (!start || !dragState) return;
    (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    const flowY = toFlowY(dragState.page, dragState.topWithinPage, pageGuideTops);
    editor.chain().command(({ tr, dispatch }) => {
      const node = tr.doc.nodeAt(dragState.pos);
      if (!node || node.type.name !== "image") return false;
      if (dispatch) tr.setNodeMarkup(dragState.pos, undefined, { ...node.attrs, flowY, x: dragState.x });
      return true;
    }).run();
    startRef.current = null;
    setDragState(null);
  }, [dragState, editor, pageGuideTops]);

  return { dragState, onPointerDown, onPointerMove, onPointerUp };
}
