import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";
import type { Slide, SlideElement, TableElement, TextElement } from "../../models";
import { RESIZE_HANDLES, type ResizeHandle } from "../../models/geometry";
import { LineHitArea, SlideElementView } from "./SlideElementView";
import { ElementContextMenu } from "./ElementContextMenu";
import { useCanvasInteraction } from "./useCanvasInteraction";
import { docFromText, tableCellText, textFormattingOf, textOf } from "../textElementFormat";
import { deckFontStack } from "../../templates/deckFonts";

interface SlideCanvasProps {
  slide: Slide | null;
  selectedId: string | null;
  /**
   * The full selection. `selectedId` remains the single "primary" element that
   * owns the resize/rotate handles; every id here gets a selection outline.
   */
  selectedIds?: string[];
  editable: boolean;
  /** Explicit zoom factor, or `null` to fit the container (the default). */
  zoom?: number | null;
  onSelect: (id: string | null) => void;
  /** Ctrl/Cmd+click or Shift+click: add or remove one element from the selection. */
  onToggleSelect?: (id: string) => void;
  /** Replaces the whole element selection at once — used by marquee select. */
  onSelectMany?: (ids: string[]) => void;
  onChange: (elementId: string, patch: Partial<SlideElement>) => void;
  /** Writes plain text into one table cell, addressed row-major. */
  onChangeTableCell?: (elementId: string, cellIndex: number, text: string) => void;
  onCommit: () => void;
  /**
   * Pointer-gesture boundaries. A drag, resize or rotate spans many `onChange`
   * calls but must be one undo step, so the editor groups everything between
   * these two into a single history entry.
   */
  onGestureStart?: () => void;
  onGestureEnd?: () => void;
  /** Right-click menu actions. Omitted in presentation mode. */
  onDeleteElement?: (id: string) => void;
  onDuplicateElement?: (id: string) => void;
  onReorderElement?: (id: string, direction: "front" | "back") => void;
  /** Presentation mode: no chrome, no interaction, fills its container. */
  presenting?: boolean;
}

const HANDLE_CURSOR: Record<ResizeHandle, string> = {
  nw: "nwse-resize", n: "ns-resize", ne: "nesw-resize", e: "ew-resize",
  se: "nwse-resize", s: "ns-resize", sw: "nesw-resize", w: "ew-resize",
};

const HANDLE_POS: Record<ResizeHandle, { left: string; top: string }> = {
  nw: { left: "0%",   top: "0%"   },
  n:  { left: "50%",  top: "0%"   },
  ne: { left: "100%", top: "0%"   },
  e:  { left: "100%", top: "50%"  },
  se: { left: "100%", top: "100%" },
  s:  { left: "50%",  top: "100%" },
  sw: { left: "0%",   top: "100%" },
  w:  { left: "0%",   top: "50%"  },
};

function InlineTextEditor({
  element,
  onChange,
  onDone,
}: {
  element: TextElement;
  onChange: (content: TextElement["content"]) => void;
  onDone: () => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const initialTextRef = useRef(textOf(element));
  const formatting = textFormattingOf(element);
  const verticalAlign = element.vAlign ?? "top";
  const justifyContent = verticalAlign === "middle"
    ? "center"
    : verticalAlign === "bottom" ? "flex-end" : "flex-start";

  useLayoutEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.innerText = initialTextRef.current;
    editor.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }, [element.id]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden" style={{ justifyContent }}>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        className="slides-inline-text-editor h-full w-full"
        style={{
          color: formatting.color,
          fontFamily: deckFontStack(formatting.fontFamily),
          fontSize: formatting.fontSize,
          fontWeight: formatting.bold ? 760 : 400,
          textAlign: formatting.align,
          lineHeight: element.lineHeight,
          letterSpacing: element.letterSpacing === undefined ? undefined : `${element.letterSpacing}px`,
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onInput={(event) => {
          const value = event.currentTarget.innerText.replace(/\r/g, "");
          onChange(docFromText(value, formatting));
        }}
        onBlur={onDone}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
    </div>
  );
}

/**
 * Row-major index of the cell under a pointer event.
 *
 * Works in fractions of the element's own box rather than deck units, so it is independent of the
 * canvas zoom: `getBoundingClientRect()` already reflects the CSS scale, and dividing by it cancels
 * the scale out. Both axes are clamped, so a click on the element's border resolves to the nearest
 * real cell instead of an out-of-range index.
 */
function cellIndexAt(element: TableElement, event: React.MouseEvent<HTMLDivElement>): number {
  const rect = event.currentTarget.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return 0;

  const fx = (event.clientX - rect.left) / rect.width;
  const fy = (event.clientY - rect.top) / rect.height;

  const { rows, columns } = element;
  const weights = element.columnWidths?.length === columns
    ? element.columnWidths
    : Array.from({ length: columns }, () => 1);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0) || columns;

  let column = columns - 1;
  let cursor = 0;
  for (let c = 0; c < columns; c++) {
    cursor += weights[c] / totalWeight;
    if (fx < cursor) { column = c; break; }
  }

  const row = Math.min(rows - 1, Math.max(0, Math.floor(fy * rows)));
  return row * columns + Math.min(columns - 1, Math.max(0, column));
}

/**
 * Editable overlay for one table cell.
 *
 * Positioned over the cell it edits rather than replacing the whole table, so the surrounding grid
 * stays visible while typing. Geometry is recomputed from the element's column weights, matching
 * `TableContent`'s layout exactly — the two must agree or the caret lands in the wrong box.
 */
function InlineTableCellEditor({
  element,
  cellIndex,
  onChange,
  onDone,
}: {
  element: TableElement;
  cellIndex: number;
  onChange: (text: string) => void;
  onDone: () => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const initialTextRef = useRef(tableCellText(element, cellIndex));

  const { rows, columns } = element;
  const row = Math.floor(cellIndex / columns);
  const column = cellIndex % columns;
  const padding = element.cellPadding ?? 12;

  const weights = element.columnWidths?.length === columns
    ? element.columnWidths
    : Array.from({ length: columns }, () => 1);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0) || columns;

  const left = weights.slice(0, column).reduce((sum, w) => sum + w, 0) / totalWeight * element.w;
  const width = (weights[column] / totalWeight) * element.w;
  const rowHeight = element.h / rows;

  useLayoutEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.innerText = initialTextRef.current;
    editor.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }, [element.id, cellIndex]);

  return (
    <div
      ref={editorRef}
      contentEditable
      suppressContentEditableWarning
      className="slides-inline-text-editor absolute"
      style={{
        left: left + padding,
        top: row * rowHeight + padding,
        width: Math.max(1, width - padding * 2),
        height: Math.max(1, rowHeight - padding * 2),
        fontWeight: element.headerRow && row === 0 ? 700 : undefined,
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
      }}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onInput={(event) => onChange(event.currentTarget.innerText.replace(/\r/g, ""))}
      onBlur={onDone}
      onKeyDown={(event) => {
        // Escape and Tab both leave the cell; Tab is how you walk a grid.
        if (event.key === "Escape" || event.key === "Tab") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}

/**
 * The slide surface.
 *
 * The canvas is always laid out at exactly DECK_CANVAS_WIDTH x DECK_CANVAS_HEIGHT and then scaled
 * with one CSS transform to fit its container. Every element position stays in deck units, so a
 * deck looks identical at any container size and maps 1:1 onto the PDF export page. The observed
 * `scale` is passed into the interaction hook, which converts pointer deltas back into deck units.
 */
export function SlideCanvas({
  slide, selectedId, selectedIds, editable, zoom = null, onSelect, onToggleSelect,
  onSelectMany, onChange, onChangeTableCell, onCommit, onGestureStart, onGestureEnd,
  onDeleteElement, onDuplicateElement, onReorderElement, presenting = false,
}: SlideCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  /** Table currently being edited, and which cell within it (row-major index). */
  const [editingCell, setEditingCell] = useState<{ elementId: string; index: number } | null>(null);
  /* Anchor of the element right-click menu, plus the ids it acts on. Captured at
     open time so the menu keeps targeting them even if the selection shifts. */
  const [menu, setMenu] = useState<{ x: number; y: number; ids: string[] } | null>(null);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      setFitScale(Math.min(width / DECK_CANVAS_WIDTH, height / DECK_CANVAS_HEIGHT));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // An explicit zoom multiplies the fit scale, so 100% still means "fills the
  // pane" regardless of window size, and the deck never renders larger than 3x.
  const scale = zoom === null ? fitScale : fitScale * zoom;
  const zoomedIn = zoom !== null && zoom > 1;

  /*
   * Middle-mouse panning while zoomed in. Kept on the scroll wrapper (not the
   * slide) so it works over elements too, and uses pointer capture so a fast
   * drag that leaves the pane keeps panning.
   */
  const panRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [panning, setPanning] = useState(false);

  const onPanStart = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 1) return;
    const el = wrapRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 1) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    panRef.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
    setPanning(true);
  }, []);

  const onPanMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const pan = panRef.current;
    const el = wrapRef.current;
    if (!pan || !el) return;
    el.scrollLeft = pan.left - (e.clientX - pan.x);
    el.scrollTop = pan.top - (e.clientY - pan.y);
  }, []);

  const onPanEnd = useCallback(() => {
    if (!panRef.current) return;
    panRef.current = null;
    setPanning(false);
  }, []);

  const {
    beginMove, beginResize, beginRotate, beginMarquee, onMarqueeMove,
    onPointerMove, onPointerUp, guides, dragging, marquee, marqueeMoved,
  } = useCanvasInteraction({
    slide, selectedId, selectedIds, editable, scale, onChange, onCommit, onSelectMany,
    onGestureStart, onGestureEnd,
  });

  /**
   * Pointer position in deck units. Measured against the slide's own client rect
   * rather than derived from a delta, so it stays correct while the canvas is
   * scaled, scrolled and centred by negative margins.
   */
  const deckPointFromEvent = useCallback((e: React.PointerEvent) => {
    const box = slideRef.current?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    return {
      x: (e.clientX - box.left) / scale,
      y: (e.clientY - box.top) / scale,
    };
  }, [scale]);

  const handleBackgroundDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (presenting) return;
    // Middle-click is the pan gesture, handled on the scroll wrapper.
    if (e.button !== 0) return;
    setEditingTextId(null);
    /* Shift/Ctrl+drag on empty canvas extends the selection, so the existing one
       must survive pointer-down; a plain click still clears it. */
    if (!(e.shiftKey || e.ctrlKey || e.metaKey)) onSelect(null);
    if (editable) beginMarquee(e, deckPointFromEvent(e));
  }, [onSelect, presenting, editable, beginMarquee, deckPointFromEvent]);

  const handleSurfaceMove = useCallback((e: React.PointerEvent) => {
    onMarqueeMove(deckPointFromEvent(e));
    onPointerMove(e);
  }, [onMarqueeMove, deckPointFromEvent, onPointerMove]);

  /**
   * Opens the element menu. Right-clicking an element outside the current
   * selection selects it first, so the menu always describes what the user
   * just pointed at; right-clicking inside a multi-selection keeps the group.
   */
  const handleElementContextMenu = useCallback((e: React.MouseEvent, element: SlideElement) => {
    if (presenting || !editable) return;
    e.preventDefault();
    e.stopPropagation();
    const inSelection = (selectedIds ?? []).includes(element.id);
    const ids = inSelection && (selectedIds?.length ?? 0) > 1 ? [...selectedIds!] : [element.id];
    if (!inSelection) onSelect(element.id);
    setMenu({ x: e.clientX, y: e.clientY, ids });
  }, [presenting, editable, selectedIds, onSelect]);

  /*
   * Lock/unlock the menu's target elements. `locked` is stored per element, so
   * a mixed selection is normalised: if anything is still unlocked the whole
   * group locks, matching how Canva and Figma resolve the same case.
   */
  const menuElements = (slide?.elements ?? []).filter((el) => menu?.ids.includes(el.id));
  const menuAllLocked = menuElements.length > 0 && menuElements.every((el) => el.locked);

  const toggleMenuLock = useCallback(() => {
    if (!menuElements.length) return;
    for (const el of menuElements) {
      onChange(el.id, { locked: !menuAllLocked } as Partial<SlideElement>);
    }
    onCommit();
  }, [menuElements, menuAllLocked, onChange, onCommit]);

  // Deselect on Escape — the canvas itself is not focusable, so this listens on the document.
  useEffect(() => {
    if (presenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditingTextId(null);
        onSelect(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSelect, presenting]);

  const background = slide?.background;
  const backgroundStyle: React.CSSProperties =
    background?.type === "color" ? { background: background.color } : { background: "#ffffff" };

  const elements = [...(slide?.elements ?? [])].sort((a, b) => a.z - b.z);

  return (
    <div
      ref={wrapRef}
      onPointerDown={onPanStart}
      onPointerMove={onPanMove}
      onPointerUp={onPanEnd}
      onPointerCancel={onPanEnd}
      // Chrome opens its autoscroll widget on middle-click without this.
      onAuxClick={(e) => { if (e.button === 1) e.preventDefault(); }}
      className={`relative flex h-full w-full items-center justify-center ${
        zoomedIn ? "slides-canvas-scroll overflow-auto" : "overflow-hidden"
      } ${panning ? "cursor-grabbing" : ""}`}
    >
      <div
        ref={slideRef}
        className={presenting ? "" : "slides-editor-canvas shadow-lg ring-1 ring-border/60"}
        style={{
          width: DECK_CANVAS_WIDTH,
          height: DECK_CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: "center center",
          flex: "0 0 auto",
          position: "relative",
          overflow: "hidden",
          borderRadius: presenting ? 0 : 28,
          /*
           * `transform` does not affect layout, so a scaled-up slide would have
           * no scrollable overflow. Negative margins collapse the untransformed
           * box to its on-screen size, which gives the scroll container real
           * extents to pan over when zoomed past fit.
           */
          margin: `${(DECK_CANVAS_HEIGHT * scale - DECK_CANVAS_HEIGHT) / 2}px ${(DECK_CANVAS_WIDTH * scale - DECK_CANVAS_WIDTH) / 2}px`,
          ...backgroundStyle,
        }}
        onPointerDown={handleBackgroundDown}
        onPointerMove={editable ? handleSurfaceMove : undefined}
        onPointerUp={editable ? onPointerUp : undefined}
        onPointerCancel={editable ? onPointerUp : undefined}
      >
        {elements.map((element) => {
          const isSelected = !presenting && element.id === selectedId;
          // Outlined as part of a multi-selection, but not the handle owner.
          const isCoSelected = !presenting
            && !isSelected
            && (selectedIds?.includes(element.id) ?? false);
          const isEditingText = editable
            && element.type === "text"
            && element.id === editingTextId;
          const isEditingCell = editable
            && element.type === "table"
            && editingCell?.elementId === element.id;
          /* A line only accepts pointer events on its stroke (see `LineHitArea`);
             its empty box must let clicks and marquee drags through to whatever
             is behind it. Selection chrome re-enables events on itself. */
          const isLine = element.type === "line";
          return (
            <div
              key={element.id}
              data-element-box
              className="absolute"
              style={{
                left: element.x,
                top: element.y,
                width: element.w,
                height: element.h,
                transform: `rotate(${element.rotation}deg)`,
                opacity: element.opacity ?? 1,
                filter: element.shadow
                  ? `drop-shadow(${element.shadow.offsetX}px ${element.shadow.offsetY}px ${element.shadow.blur}px ${element.shadow.color})`
                  : undefined,
                pointerEvents: isLine && !presenting ? "none" : undefined,
                /* A locked element still selects, so it gets the normal arrow —
                   `not-allowed` claimed the click would do nothing, which was
                   never true and read as the editor being broken. */
                cursor: presenting || !editable
                  ? "default"
                  : element.locked ? "default"
                  : isEditingText ? "text" : "move",
                /* A locked element gets a muted outline rather than the primary
                   one: it is selected, but it cannot be moved or resized, and a
                   full-strength ring with no handles looked like a rendering bug. */
                outline: isSelected
                  ? element.locked
                    ? `${1.5 / scale}px dashed var(--color-txt-4)`
                    : `${1.5 / scale}px solid var(--color-primary-300)`
                  : isCoSelected
                    ? `${1.5 / scale}px dashed var(--color-primary-300)`
                    : undefined,
                // Scale-corrected so the ring stays hairline-thin at any zoom,
                // instead of thickening as the canvas scales down.
                outlineOffset: 3 / scale,
                borderRadius: isSelected || isCoSelected ? 3 / scale : undefined,
              }}
              onPointerDown={(e) => {
                if (presenting || e.button !== 0) return;
                if (!editable || isEditingText) return;
                /*
                 * Locked elements do NOT claim the press. Templates ship a
                 * full-bleed locked background card, so swallowing the event
                 * here meant a drag anywhere over the slide hit that card
                 * instead of starting a marquee. Letting it bubble lets the
                 * surface run the rubber band; a click that never becomes a
                 * drag still selects this element via `onPointerUp` below.
                 */
                if (element.locked) return;
                /* Claim the event before anything else: if it reaches the
                   surface handler, that treats it as a press on empty canvas
                   and clears the selection this element just made. */
                e.stopPropagation();
                // Shift and Ctrl/Cmd both add/remove one element, the convention
                // in Canva, Figma and PowerPoint alike.
                if ((e.shiftKey || e.ctrlKey || e.metaKey) && onToggleSelect) {
                  onToggleSelect(element.id);
                  return;
                }
                /* Dragging any member of a multi-selection moves the whole group;
                   clicking an element outside it replaces the selection. Testing
                   `isCoSelected` here was wrong: it excludes the primary by
                   definition, so pressing the primary re-selected it alone and
                   collapsed the group before the drag had a chance to run. */
                const inSelection = (selectedIds?.length ?? 0) > 1
                  && (selectedIds?.includes(element.id) ?? false);
                if (!inSelection) onSelect(element.id);
                /* `element` and the group are passed explicitly: `onSelect` above
                   has not re-rendered yet, and `beginMove` may itself be a
                   callback from an earlier render — see `beginMove`. */
                const group = inSelection
                  ? elements.filter((el) => selectedIds?.includes(el.id))
                  : [element];
                beginMove(e, element, group);
              }}
              onClick={(e) => {
                /* Locked elements select on a completed click rather than on
                   press, so press-and-drag stays available for the marquee. A
                   drag that ends elsewhere never fires click on this element. */
                if (presenting || !editable || !element.locked || isEditingText) return;
                // The press that began a real marquee must not also select this.
                if (marqueeMoved()) return;
                e.stopPropagation();
                if ((e.shiftKey || e.ctrlKey || e.metaKey) && onToggleSelect) {
                  onToggleSelect(element.id);
                  return;
                }
                onSelect(element.id);
              }}
              /* Pointer capture from `beginMove` lands on this box, so the drag
                 must be tracked here; the surface handlers stop receiving events
                 for the rest of the gesture. */
              onPointerMove={editable && !presenting ? onPointerMove : undefined}
              onPointerUp={editable && !presenting ? onPointerUp : undefined}
              onPointerCancel={editable && !presenting ? onPointerUp : undefined}
              onDoubleClick={(event) => {
                if (presenting || !editable || element.locked) return;
                if (element.type === "text") {
                  event.stopPropagation();
                  onSelect(element.id);
                  setEditingTextId(element.id);
                  return;
                }
                if (element.type === "table") {
                  event.stopPropagation();
                  onSelect(element.id);
                  setEditingCell({ elementId: element.id, index: cellIndexAt(element, event) });
                }
              }}
              /* Locked elements get the menu too — it is the only way to unlock
                 them, so skipping it here would make the lock permanent. */
              onContextMenu={(event) => handleElementContextMenu(event, element)}
            >
              {isEditingText && element.type === "text" ? (
                <InlineTextEditor
                  element={element}
                  onChange={(content) => onChange(element.id, { content } as Partial<SlideElement>)}
                  onDone={() => {
                    setEditingTextId(null);
                    onCommit();
                  }}
                />
              ) : (
                <SlideElementView element={element} />
              )}

              {/* Overlays the rendered grid rather than replacing it, so the rest of the table
                  stays visible and in place while one cell is being typed into. */}
              {isEditingCell && element.type === "table" ? (
                <InlineTableCellEditor
                  element={element}
                  cellIndex={editingCell.index}
                  onChange={(text) => onChangeTableCell?.(element.id, editingCell.index, text)}
                  onDone={() => {
                    setEditingCell(null);
                    onCommit();
                  }}
                />
              ) : null}

              {isLine && !presenting ? <LineHitArea element={element} /> : null}

              {/* Handles are hidden while a marquee is active: the band keeps
                  re-pointing `selectedId` at whichever element it last touched,
                  and flashing handles under the cursor read as a bug. */}
              {isSelected && editable && !element.locked && !isEditingText && !marquee ? (
                <>
                  {RESIZE_HANDLES.map((handle) => (
                    <div
                      key={handle}
                      role="presentation"
                      onPointerDown={beginResize(handle)}
                      style={{
                        position: "absolute",
                        left: HANDLE_POS[handle].left,
                        top: HANDLE_POS[handle].top,
                        width: 11 / scale,
                        height: 11 / scale,
                        marginLeft: -5.5 / scale,
                        marginTop: -5.5 / scale,
                        // Round white handle with a colored ring, matching the
                        // current UI language (the old flat square was 1.x).
                        background: "#fff",
                        border: `${2 / scale}px solid var(--color-primary-300)`,
                        borderRadius: "50%",
                        boxShadow: `0 ${1 / scale}px ${3 / scale}px rgba(15, 20, 35, 0.28)`,
                        cursor: HANDLE_CURSOR[handle],
                        pointerEvents: "auto",
                      }}
                    />
                  ))}
                  <div
                    role="presentation"
                    onPointerDown={beginRotate}
                    title="Rotiraj"
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: -28 / scale,
                      width: 14 / scale,
                      height: 14 / scale,
                      marginLeft: -7 / scale,
                      background: "#fff",
                      border: `${2 / scale}px solid var(--color-primary-300)`,
                      borderRadius: "50%",
                      cursor: "grab",
                      pointerEvents: "auto",
                    }}
                  />
                </>
              ) : null}
            </div>
          );
        })}

        {/* Rubber-band selection rectangle. Border/radius are scale-corrected so
            it stays a hairline at any zoom, like the selection outlines. */}
        {marquee ? (
          <div
            className="slides-marquee pointer-events-none absolute"
            style={{
              left: marquee.x,
              top: marquee.y,
              width: marquee.w,
              height: marquee.h,
              borderWidth: 1.5 / scale,
              borderRadius: 3 / scale,
            }}
          />
        ) : null}

        {/* Alignment guides, drawn only while dragging. */}
        {dragging && guides.map((g, i) => (
          <div
            key={i}
            className="pointer-events-none absolute"
            style={
              g.axis === "x"
                ? { left: g.at, top: 0, width: 1 / scale, height: DECK_CANVAS_HEIGHT, background: "var(--color-signal-400, #fc6d26)" }
                : { top: g.at, left: 0, height: 1 / scale, width: DECK_CANVAS_WIDTH, background: "var(--color-signal-400, #fc6d26)" }
            }
          />
        ))}
      </div>

      {menu && menuElements.length ? (
        <ElementContextMenu
          point={menu}
          locked={menuAllLocked}
          count={menuElements.length}
          editable={editable}
          onClose={() => setMenu(null)}
          onToggleLock={toggleMenuLock}
          onDuplicate={() => onDuplicateElement?.(menu.ids[0])}
          onBringFront={() => onReorderElement?.(menu.ids[0], "front")}
          onSendBack={() => onReorderElement?.(menu.ids[0], "back")}
          onDelete={() => menu.ids.forEach((id) => onDeleteElement?.(id))}
        />
      ) : null}
    </div>
  );
}
