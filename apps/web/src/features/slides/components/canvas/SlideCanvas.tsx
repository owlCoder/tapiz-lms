import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";
import type { Slide, SlideElement } from "../../models";
import { ElementContextMenu } from "./ElementContextMenu";
import { SlideElementLayer } from "./SlideElementLayer";
import { useCanvasInteraction } from "./useCanvasInteraction";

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
        <SlideElementLayer
          elements={elements}
          selectedId={selectedId}
          selectedIds={selectedIds}
          editable={editable}
          presenting={presenting}
          scale={scale}
          editingTextId={editingTextId}
          editingCell={editingCell}
          marquee={marquee}
          onSelect={onSelect}
          onToggleSelect={onToggleSelect}
          onChange={onChange}
          onChangeTableCell={onChangeTableCell}
          onCommit={onCommit}
          onSetEditingTextId={setEditingTextId}
          onSetEditingCell={setEditingCell}
          beginMove={beginMove}
          beginResize={beginResize}
          beginRotate={beginRotate}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          marqueeMoved={marqueeMoved}
          onContextMenu={handleElementContextMenu}
        />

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
