import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EMPTY_DECK_CONTENT, DECK_CANVAS_WIDTH, DECK_CANVAS_HEIGHT } from "@tapizlabs/sdk/contracts";
import type { DeckContent, DeckConfig, DeckDto, Slide, SlideElement, ShapeKind } from "../models";
import { newId } from "../models/geometry";
import { useDeckAutosave, useDeckLease, type DeckDraft } from "../hooks";
import { applyThemeToSlides, createTemplateDeck } from "../templates/deckTemplates";
import { docFromText, textFormattingOf } from "./textElementFormat";

/** Edge or axis an aligned selection snaps to. `centerX`/`centerY` are the two centring axes. */
export type ElementAlign = "left" | "centerX" | "right" | "top" | "centerY" | "bottom";

const DEFAULT_TEXT_SIZE = { w: 800, h: 200 };
const DEFAULT_SHAPE_SIZE = { w: 320, h: 240 };

function emptySlide(background = "#ffffff"): Slide {
  return { id: newId("s"), background: { type: "color", color: background }, elements: [] };
}

function cloneSlide(source: Slide): Slide {
  return {
    ...structuredClone(source),
    id: newId("s"),
    elements: source.elements.map((element) => ({
      ...structuredClone(element),
      id: newId("e"),
    })),
  };
}

interface SlideClipboard {
  mode: "copy" | "cut";
  sourceDeckId: number;
  sourceSlideId: string;
  slide: Slide;
}

/*
 * Element clipboard, deliberately module-level rather than component state:
 * copying in one deck and pasting in another means the editor re-initialises in
 * between (which resets every piece of per-deck state, including the slide
 * clipboard). Hoisting it out of the hook is what makes cross-deck paste work.
 */
let elementClipboard: SlideElement[] = [];

/** Highest z in a slide, so a newly inserted element always lands on top. */
function nextZ(slide: Slide): number {
  return slide.elements.reduce((max, e) => Math.max(max, e.z), -1) + 1;
}

function contrastingText(slide: Slide): string {
  const color = slide.background?.type === "color" ? slide.background.color : "#ffffff";
  const hex = color.replace("#", "");
  const normalized = hex.length === 3 ? hex.split("").map((value) => value + value).join("") : hex;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 145 ? "#171321" : "#ffffff";
}

/**
 * Owns the deck editing session: the working draft, the current slide/selection, all slide and
 * element mutations, and the lease + autosave wiring.
 *
 * The draft lives in state (so the canvas re-renders) AND in a ref (so autosave's interval and the
 * unload handler can read the latest value without being re-created on every keystroke or pointer
 * move). Every mutation goes through `commit`, which keeps those two in sync and marks the draft
 * dirty exactly once per change.
 */
export function useDeckEditorManager(deck: DeckDto | null) {
  /*
   * A lock beats permission outright: the server refuses the lease on a locked deck, so asking for
   * one would only produce a failed request and an error state. Not requesting it keeps the editor
   * cleanly read-only and leaves `leaseState` at "idle", which is why the lock notice below is
   * rendered from `deck.locked` rather than from a lease error.
   */
  const isLocked = deck?.locked === true;
  const canEditDeck = !isLocked && (
    deck?.permission === "owner" || deck?.permission === "edit" || deck?.permission === "subject"
  );
  const { state: leaseState, sessionId, canEdit } = useDeckLease(deck?.id ?? null, canEditDeck);

  const [draft, setDraft] = useState<DeckDraft>(() => ({
    slides: (deck?.slides as DeckContent) ?? { ...EMPTY_DECK_CONTENT },
    deckConfig: (deck?.deckConfig as DeckConfig) ?? {},
  }));
  const draftRef = useRef<DeckDraft>(draft);

  const [activeIndex, setActiveIndex] = useState(0);
  /*
   * Element selection is a set so Ctrl+A can select every element on the
   * slide. `selectedId` below stays exposed as the "single selection" view
   * (the last/only id) because drag, resize and the inspector are inherently
   * single-target; they keep reading it unchanged.
   */
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedSlideIds, setSelectedSlideIds] = useState<string[]>([]);
  const [slideClipboard, setSlideClipboard] = useState<SlideClipboard | null>(null);
  const undoStackRef = useRef<DeckDraft[]>([]);
  const redoStackRef = useRef<DeckDraft[]>([]);
  const historyGroupRef = useRef<{ key: string; touchedAt: number } | null>(null);
  /*
   * Set while a pointer gesture (drag, resize, rotate) is running. A gesture is
   * one undo step no matter how many frames or elements it touches, so the
   * first commit inside it pushes a snapshot and the rest fold into that one.
   * The time-window coalescing below cannot express this: a drag lasting over
   * 900ms split into several undo entries, and a group drag alternated its
   * coalesce key between elements every frame, so each frame pushed its own
   * snapshot — undo then rewound one frame of one element at a time.
   */
  const gestureRef = useRef<{ pushed: boolean } | null>(null);
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });

  const { status, markDirty, flush } = useDeckAutosave(deck?.id ?? null, draftRef, sessionId, canEdit);

  const selectedId = selectedIds.length ? selectedIds[selectedIds.length - 1] : null;

  /*
   * Selecting a single element (or clearing) is by far the common case, so the
   * existing `setSelectedId(x)` call sites keep their exact signature. Closes
   * only over the two state setters, so its identity is stable in practice.
   */
  const setSelectedId = useCallback((id: string | null) => {
    setSelectedIds(id ? [id] : []);
    setSelectedSlideIds([]);
  }, []);

  const toggleSelectedId = useCallback((id: string) => {
    setSelectedSlideIds([]);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  /**
   * Replaces the element selection wholesale. Marquee select calls this on every
   * pointer move, so it bails out when the set is unchanged — otherwise a drag
   * over empty canvas would re-render the whole editor on each frame.
   */
  const selectManyIds = useCallback((ids: string[]) => {
    setSelectedSlideIds((prev) => (prev.length ? [] : prev));
    setSelectedIds((prev) => (
      prev.length === ids.length && prev.every((id, i) => id === ids[i]) ? prev : ids
    ));
  }, []);

  const toggleSelectedSlideId = useCallback((slideId: string) => {
    setSelectedIds([]);
    setSelectedSlideIds((prev) => (
      prev.includes(slideId) ? prev.filter((x) => x !== slideId) : [...prev, slideId]
    ));
  }, []);

  // Reload the draft whenever a different deck opens. A deck with no slides gets one empty slide so
  // the canvas is never blank on first open.
  useEffect(() => {
    if (!deck) return;
    const incoming = (deck.slides as DeckContent) ?? { ...EMPTY_DECK_CONTENT };
    const config = (deck.deckConfig as DeckConfig) ?? {};
    const defaultBackground = config.background?.type === "color" ? config.background.color : "#ffffff";
    const slides = incoming.slides.length ? incoming.slides : [emptySlide(defaultBackground)];
    const next: DeckDraft = {
      slides: { version: incoming.version || 1, slides },
      deckConfig: config,
    };
    draftRef.current = next;
    setDraft(next); // eslint-disable-line react-hooks/set-state-in-effect
    setActiveIndex(0);
    setSelectedId(null);
    setSlideClipboard(null);
    undoStackRef.current = [];
    redoStackRef.current = [];
    historyGroupRef.current = null;
    gestureRef.current = null;
    setHistoryState({ canUndo: false, canRedo: false });
  }, [deck, setSelectedId]);

  const commit = useCallback((next: DeckDraft, coalesceKey?: string) => {
    const now = Date.now();
    const currentGroup = historyGroupRef.current;
    const gesture = gestureRef.current;
    /* Inside a gesture only the first commit records history: everything from
       pointer-down to pointer-up is a single step. Outside one, fall back to the
       time window, which is what keeps a burst of typing from filling the stack. */
    const coalesced = gesture
      ? gesture.pushed
      : coalesceKey
        && currentGroup?.key === coalesceKey
        && now - currentGroup.touchedAt < 900;
    if (!coalesced) {
      undoStackRef.current = [...undoStackRef.current.slice(-79), structuredClone(draftRef.current)];
    }
    if (gesture) gesture.pushed = true;
    historyGroupRef.current = coalesceKey ? { key: coalesceKey, touchedAt: now } : null;
    redoStackRef.current = [];
    draftRef.current = next;
    setDraft(next);
    setHistoryState({ canUndo: true, canRedo: false });
    markDirty();
  }, [markDirty]);

  /**
   * Marks the start of a pointer gesture, so every change until `endGesture`
   * collapses into one undo step. Safe to call repeatedly; a nested begin keeps
   * the outer gesture rather than starting a second one.
   */
  const beginGesture = useCallback(() => {
    if (!gestureRef.current) gestureRef.current = { pushed: false };
  }, []);

  const endGesture = useCallback(() => {
    gestureRef.current = null;
    // The next non-gesture edit must not fold into the gesture's group.
    historyGroupRef.current = null;
  }, []);

  const slides = draft.slides.slides;
  const activeSlide = slides[activeIndex] ?? null;

  const mutateSlides = useCallback((
    fn: (slides: Slide[]) => Slide[],
    coalesceKey?: string,
  ) => {
    const current = draftRef.current;
    commit(
      { ...current, slides: { ...current.slides, slides: fn(current.slides.slides) } },
      coalesceKey,
    );
  }, [commit]);

  const undo = useCallback(() => {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    redoStackRef.current = [...redoStackRef.current.slice(-79), structuredClone(draftRef.current)];
    draftRef.current = previous;
    setDraft(previous);
    historyGroupRef.current = null;
    gestureRef.current = null;
    /* Keep the selection on elements that still exist. Clearing it outright
       meant undoing a move dropped the element you were adjusting, so the next
       undo had to be aimed by re-selecting it first. */
    setSelectedIds((ids) => {
      const alive = new Set(previous.slides.slides.flatMap((s) => s.elements.map((e) => e.id)));
      return ids.filter((id) => alive.has(id));
    });
    setActiveIndex((index) => Math.min(index, Math.max(0, previous.slides.slides.length - 1)));
    setHistoryState({
      canUndo: undoStackRef.current.length > 0,
      canRedo: redoStackRef.current.length > 0,
    });
    markDirty();
  }, [markDirty]);

  const redo = useCallback(() => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current = [...undoStackRef.current.slice(-79), structuredClone(draftRef.current)];
    draftRef.current = next;
    setDraft(next);
    historyGroupRef.current = null;
    gestureRef.current = null;
    setSelectedIds((ids) => {
      const alive = new Set(next.slides.slides.flatMap((s) => s.elements.map((e) => e.id)));
      return ids.filter((id) => alive.has(id));
    });
    setActiveIndex((index) => Math.min(index, Math.max(0, next.slides.slides.length - 1)));
    setHistoryState({
      canUndo: undoStackRef.current.length > 0,
      canRedo: redoStackRef.current.length > 0,
    });
    markDirty();
  }, [markDirty]);

  // --- slide operations ---

  const addSlide = useCallback(() => {
    const currentDraft = draftRef.current;
    const current = currentDraft.slides.slides;
    const defaultBackground = currentDraft.deckConfig.background?.type === "color"
      ? currentDraft.deckConfig.background.color
      : "#ffffff";
    mutateSlides((s) => [...s, emptySlide(defaultBackground)]);
    setActiveIndex(current.length);
    setSelectedId(null);
  }, [mutateSlides, setSelectedId]);

  const deleteSlide = useCallback((index: number) => {
    const deletedId = draftRef.current.slides.slides[index]?.id;
    mutateSlides((s) => (s.length <= 1 ? s : s.filter((_, i) => i !== index)));
    setActiveIndex((i) => Math.max(0, i >= index ? i - 1 : i));
    setSelectedId(null);
    if (deletedId) {
      setSlideClipboard((current) =>
        current?.mode === "cut" && current.sourceSlideId === deletedId ? null : current);
    }
  }, [mutateSlides, setSelectedId]);

  const moveSlide = useCallback((from: number, to: number) => {
    mutateSlides((s) => {
      if (to < 0 || to >= s.length) return s;
      const next = [...s];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setActiveIndex(to);
  }, [mutateSlides]);

  const duplicateSlide = useCallback((index: number) => {
    const source = draftRef.current.slides.slides[index];
    if (!source) return;
    const copy = cloneSlide(source);
    mutateSlides((items) => [...items.slice(0, index + 1), copy, ...items.slice(index + 1)]);
    setActiveIndex(index + 1);
    setSelectedId(null);
  }, [mutateSlides, setSelectedId]);

  const copySlide = useCallback((index: number) => {
    const source = draftRef.current.slides.slides[index];
    if (!source || !deck) return;
    setSlideClipboard({
      mode: "copy",
      sourceDeckId: deck.id,
      sourceSlideId: source.id,
      slide: structuredClone(source),
    });
  }, [deck]);

  const cutSlide = useCallback((index: number) => {
    const source = draftRef.current.slides.slides[index];
    if (!source || !deck) return;
    setSlideClipboard({
      mode: "cut",
      sourceDeckId: deck.id,
      sourceSlideId: source.id,
      slide: structuredClone(source),
    });
  }, [deck]);

  const pasteSlide = useCallback((afterIndex: number) => {
    if (!slideClipboard || !deck) return;
    const current = draftRef.current;
    const items = current.slides.slides;
    const safeAfterIndex = Math.max(0, Math.min(afterIndex, items.length - 1));

    if (slideClipboard.mode === "cut" && slideClipboard.sourceDeckId === deck.id) {
      const sourceIndex = items.findIndex((item) => item.id === slideClipboard.sourceSlideId);
      if (sourceIndex >= 0) {
        const next = [...items];
        const [moved] = next.splice(sourceIndex, 1);
        const insertIndex = Math.max(
          0,
          Math.min(
            safeAfterIndex + 1 - (sourceIndex <= safeAfterIndex ? 1 : 0),
            next.length,
          ),
        );
        next.splice(insertIndex, 0, moved);
        commit({ ...current, slides: { ...current.slides, slides: next } });
        setActiveIndex(insertIndex);
        setSelectedId(null);
        setSlideClipboard(null);
        return;
      }
    }

    const pasted = cloneSlide(slideClipboard.slide);
    const insertIndex = safeAfterIndex + 1;
    commit({
      ...current,
      slides: {
        ...current.slides,
        slides: [...items.slice(0, insertIndex), pasted, ...items.slice(insertIndex)],
      },
    });
    setActiveIndex(insertIndex);
    setSelectedId(null);
    if (slideClipboard.mode === "cut") setSlideClipboard(null);
  }, [commit, deck, slideClipboard, setSelectedId]);

  const setSlideBackground = useCallback((color: string) => {
    mutateSlides(
      (s) => s.map((slide, i) =>
        i === activeIndex ? { ...slide, background: { type: "color", color } } : slide),
      `background:${activeIndex}`,
    );
  }, [mutateSlides, activeIndex]);

  /** Same colour on every slide, as one undo step rather than one per slide. */
  const setAllSlideBackgrounds = useCallback((color: string) => {
    mutateSlides(
      (s) => s.map((slide) => ({ ...slide, background: { type: "color" as const, color } })),
      `background:all:${color}`,
    );
  }, [mutateSlides]);

  const setSlideNotes = useCallback((notes: string) => {
    mutateSlides((s) => s.map((slide, i) => (i === activeIndex ? { ...slide, notes } : slide)));
  }, [mutateSlides, activeIndex]);

  // --- element operations ---

  const addElement = useCallback((element: SlideElement) => {
    mutateSlides((s) => s.map((slide, i) =>
      i === activeIndex ? { ...slide, elements: [...slide.elements, element] } : slide));
    setSelectedId(element.id);
  }, [mutateSlides, activeIndex, setSelectedId]);

  const addText = useCallback((text = "") => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    const fontFamily = draftRef.current.deckConfig.fontFamily ?? "Arial";
    addElement({
      id: newId("e"), type: "text",
      x: 200, y: 300, ...DEFAULT_TEXT_SIZE, rotation: 0, z: nextZ(slide),
      content: {
        type: "doc",
        content: [{
          type: "paragraph",
          content: text ? [{
            type: "text",
            text,
            marks: [{
              type: "textStyle",
              attrs: { color: contrastingText(slide), fontSize: "24px", fontFamily },
            }],
          }] : [],
        }],
      },
    } as SlideElement);
  }, [addElement, activeIndex]);

  const addShape = useCallback((shape: ShapeKind) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    addElement({
      id: newId("e"), type: "shape", shape,
      x: 400, y: 400, ...DEFAULT_SHAPE_SIZE, rotation: 0, z: nextZ(slide),
      fill: draftRef.current.deckConfig.accentColor ?? "#7759c2",
    } as SlideElement);
  }, [addElement, activeIndex]);

  /**
   * Places an already-uploaded image. `fileId` is a storage reference, never bytes, so a deck's
   * jsonb stays small no matter how many images it holds.
   *
   * Sized to fit inside a centered half-canvas box at the image's true aspect ratio, so a portrait
   * photo is not stretched into a landscape frame and the user has nothing to correct by hand.
   */
  const addImage = useCallback((fileId: string, intrinsic?: { width: number | null; height: number | null }) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;

    const maxW = DECK_CANVAS_WIDTH / 2;
    const maxH = DECK_CANVAS_HEIGHT / 2;
    let w = maxW;
    let h = maxH;
    if (intrinsic?.width && intrinsic?.height) {
      const scale = Math.min(maxW / intrinsic.width, maxH / intrinsic.height);
      w = Math.round(intrinsic.width * scale);
      h = Math.round(intrinsic.height * scale);
    }

    addElement({
      id: newId("e"), type: "image", fileId,
      x: Math.round((DECK_CANVAS_WIDTH - w) / 2),
      y: Math.round((DECK_CANVAS_HEIGHT - h) / 2),
      w, h, rotation: 0, z: nextZ(slide),
      // "contain" because the box already matches the aspect ratio; "cover" would crop on any
      // later manual resize.
      fit: "contain",
    } as SlideElement);
  }, [addElement, activeIndex]);

  const addLine = useCallback((endArrow = false) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    addElement({
      id: newId("e"), type: "line",
      x: 400, y: 500, w: 600, h: 40, rotation: 0, z: nextZ(slide),
      stroke: contrastingText(slide), strokeWidth: 4, endArrow,
    } as SlideElement);
  }, [addElement, activeIndex]);

  /*
   * Inserts an empty grid, centred, sized so a default 3x3 lands at a readable scale on the
   * projection surface rather than as a thumbnail the author has to resize before using.
   */
  const addTable = useCallback((rows: number, columns: number) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;

    const w = Math.min(DECK_CANVAS_WIDTH - 240, Math.max(600, columns * 320));
    const h = Math.min(DECK_CANVAS_HEIGHT - 240, Math.max(240, rows * 110));

    addElement({
      id: newId("e"), type: "table", rows, columns,
      // Row-major and exactly `rows * columns` long — the invariant the schema enforces.
      cells: Array.from({ length: rows * columns }, () => ({
        content: { type: "doc" as const, content: [{ type: "paragraph" }] },
      })),
      columnWidths: Array.from({ length: columns }, () => 1),
      headerRow: true,
      x: Math.round((DECK_CANVAS_WIDTH - w) / 2),
      y: Math.round((DECK_CANVAS_HEIGHT - h) / 2),
      w, h, rotation: 0, z: nextZ(slide),
      borderColor: "#d1d0d3", borderWidth: 2, cellPadding: 12,
    } as SlideElement);
  }, [addElement, activeIndex]);

  /*
   * Writes plain text into one cell, keeping the grid's invariant intact.
   *
   * Replacing the cell's whole doc rather than patching it is deliberate: cell editing on the
   * canvas is single-line plain text, so anything richer would be lost on the next keystroke
   * anyway. Rich cell content still round-trips untouched when it arrives from a template.
   */
  const setTableCellText = useCallback((elementId: string, index: number, text: string) => {
    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => {
          if (e.id !== elementId || e.type !== "table") return e;
          if (index < 0 || index >= e.cells.length) return e;
          const cells = e.cells.map((cell, cellIndex) => (
            cellIndex === index
              ? {
                ...cell,
                content: {
                  type: "doc" as const,
                  content: [text
                    ? { type: "paragraph", content: [{ type: "text", text }] }
                    : { type: "paragraph" }],
                },
              }
              : cell
          ));
          return { ...e, cells } as SlideElement;
        }),
      })),
      // Keyed per cell so consecutive edits to the same cell coalesce into one undo step.
      `table-cell:${activeIndex}:${elementId}:${index}`,
    );
  }, [mutateSlides, activeIndex]);

  /*
   * Rewrites the whole text of one element, on any slide.
   *
   * Takes an explicit `slideIndex` rather than using `activeIndex` because find & replace walks the
   * whole deck: "replace all" must be able to touch slides the user is not currently looking at.
   * Text elements keep their formatting (the doc is rebuilt from the element's own formatting);
   * table cells go through the same single-paragraph shape `setTableCellText` writes.
   */
  const setElementText = useCallback((
    slideIndex: number,
    elementId: string,
    text: string,
    cellIndex?: number,
  ) => {
    mutateSlides(
      (s) => s.map((slide, i) => (i !== slideIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => {
          if (e.id !== elementId || e.locked) return e;
          if (e.type === "text") {
            return { ...e, content: docFromText(text, textFormattingOf(e)) } as SlideElement;
          }
          if (e.type === "table" && cellIndex !== undefined
            && cellIndex >= 0 && cellIndex < e.cells.length) {
            const cells = e.cells.map((cell, index) => (
              index === cellIndex
                ? {
                  ...cell,
                  content: {
                    type: "doc" as const,
                    content: [text
                      ? { type: "paragraph", content: [{ type: "text", text }] }
                      : { type: "paragraph" }],
                  },
                }
                : cell
            ));
            return { ...e, cells } as SlideElement;
          }
          return e;
        }),
      })),
      `replace:${slideIndex}:${elementId}:${cellIndex ?? "-"}`,
    );
  }, [mutateSlides]);

  const updateElement = useCallback((elementId: string, patch: Partial<SlideElement>) => {
    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => (e.id === elementId ? { ...e, ...patch } as SlideElement : e)),
      })),
      `element:${activeIndex}:${elementId}`,
    );
  }, [mutateSlides, activeIndex]);

  const deleteElement = useCallback((elementId: string) => {
    mutateSlides((s) => s.map((slide, i) => (i !== activeIndex ? slide : {
      ...slide, elements: slide.elements.filter((e) => e.id !== elementId),
    })));
    setSelectedId(null);
  }, [mutateSlides, activeIndex, setSelectedId]);

  const reorderElement = useCallback((elementId: string, direction: "front" | "back") => {
    mutateSlides((s) => s.map((slide, i) => {
      if (i !== activeIndex) return slide;
      const zs = slide.elements.map((e) => e.z);
      const target = direction === "front" ? Math.max(...zs) + 1 : Math.min(...zs) - 1;
      return {
        ...slide,
        elements: slide.elements.map((e) => (e.id === elementId ? { ...e, z: target } : e)),
      };
    }));
  }, [mutateSlides, activeIndex]);

  const duplicateElement = useCallback((elementId: string) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    const source = slide?.elements.find((e) => e.id === elementId);
    if (!slide || !source) return;
    addElement({ ...source, id: newId("e"), x: source.x + 40, y: source.y + 40, z: nextZ(slide) });
  }, [addElement, activeIndex]);

  /** Copies the current element selection; works across decks (see `elementClipboard`). */
  const copySelectedElements = useCallback(() => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide || selectedIds.length === 0) return;
    const picked = slide.elements.filter((e) => selectedIds.includes(e.id));
    if (!picked.length) return;
    elementClipboard = picked.map((e) => structuredClone(e));
  }, [activeIndex, selectedIds]);

  /**
   * Pastes onto the active slide, nudged so the copy is visibly distinct from
   * the original. Ids are regenerated, so pasting into the source slide (or
   * repeatedly) never collides.
   */
  const pasteElements = useCallback(() => {
    if (!elementClipboard.length) return;
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    const baseZ = nextZ(slide);
    const pasted = elementClipboard.map((element, i) => ({
      ...structuredClone(element),
      id: newId("e"),
      x: element.x + 40,
      y: element.y + 40,
      z: baseZ + i,
    }));
    mutateSlides((s) => s.map((item, i) =>
      i === activeIndex ? { ...item, elements: [...item.elements, ...pasted] } : item));
    setSelectedIds(pasted.map((e) => e.id));
  }, [activeIndex, mutateSlides]);

  const applyTemplate = useCallback((templateId: string, replaceSlides: boolean) => {
    const current = draftRef.current;
    const themed = replaceSlides
      ? createTemplateDeck(templateId)
      : applyThemeToSlides(current.slides.slides, templateId);
    commit({
      slides: { ...current.slides, slides: themed.slides },
      deckConfig: themed.deckConfig,
    });
    if (replaceSlides) {
      setActiveIndex(0);
      setSelectedId(null);
    }
  }, [commit, setSelectedId]);

  const selectedElement = useMemo(
    () => activeSlide?.elements.find((e) => e.id === selectedId) ?? null,
    [activeSlide, selectedId],
  );

  const selectedElements = useMemo(
    () => (activeSlide?.elements ?? []).filter((e) => selectedIds.includes(e.id)),
    [activeSlide, selectedIds],
  );

  /** Ctrl+A inside a slide: every element on the current slide. */
  const selectAllElements = useCallback(() => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    setSelectedSlideIds([]);
    setSelectedIds(slide.elements.map((e) => e.id));
  }, [activeIndex]);

  /** Ctrl+A outside a slide: every slide in the deck. */
  const selectAllSlides = useCallback(() => {
    setSelectedIds([]);
    setSelectedSlideIds(draftRef.current.slides.slides.map((s) => s.id));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setSelectedSlideIds([]);
  }, []);

  const deleteSelectedElements = useCallback(() => {
    if (!selectedIds.length) return;
    const removing = new Set(selectedIds);
    mutateSlides((s) => s.map((slide, i) => (i !== activeIndex ? slide : {
      ...slide, elements: slide.elements.filter((e) => !removing.has(e.id)),
    })));
    setSelectedIds([]);
  }, [mutateSlides, activeIndex, selectedIds]);

  const cutSelectedElements = useCallback(() => {
    copySelectedElements();
    deleteSelectedElements();
  }, [copySelectedElements, deleteSelectedElements]);

  /* Group move: one commit for the whole set so undo restores it in a single
     step, and so autosave sees one change rather than N. */
  const moveSelectedElements = useCallback((dx: number, dy: number) => {
    if (!selectedIds.length) return;
    const moving = new Set(selectedIds);
    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => (
          moving.has(e.id) ? { ...e, x: e.x + dx, y: e.y + dy } as SlideElement : e
        )),
      })),
      `move-many:${activeIndex}`,
    );
  }, [mutateSlides, activeIndex, selectedIds]);

  /*
   * Aligns the selection along one edge or axis.
   *
   * With two or more elements selected the target is the selection's own bounding box, which is
   * what every deck editor does: "align left" pulls them to the leftmost element rather than to
   * the slide. A single element has no bounding box worth aligning to, so it aligns to the canvas
   * instead - that is the only sensible reading of "centre this" for one block.
   *
   * Locked elements are skipped but still count towards the bounds, so aligning around a pinned
   * element does what it looks like.
   */
  const alignSelectedElements = useCallback((edge: ElementAlign) => {
    const targets = selectedElements.filter((e) => !e.locked);
    if (!targets.length) return;

    const useCanvas = selectedElements.length < 2;
    const minX = useCanvas ? 0 : Math.min(...selectedElements.map((e) => e.x));
    const minY = useCanvas ? 0 : Math.min(...selectedElements.map((e) => e.y));
    const maxX = useCanvas ? DECK_CANVAS_WIDTH : Math.max(...selectedElements.map((e) => e.x + e.w));
    const maxY = useCanvas ? DECK_CANVAS_HEIGHT : Math.max(...selectedElements.map((e) => e.y + e.h));

    const moved = new Map<string, { x?: number; y?: number }>();
    for (const e of targets) {
      switch (edge) {
        case "left":    moved.set(e.id, { x: Math.round(minX) }); break;
        case "right":   moved.set(e.id, { x: Math.round(maxX - e.w) }); break;
        case "centerX": moved.set(e.id, { x: Math.round((minX + maxX - e.w) / 2) }); break;
        case "top":     moved.set(e.id, { y: Math.round(minY) }); break;
        case "bottom":  moved.set(e.id, { y: Math.round(maxY - e.h) }); break;
        case "centerY": moved.set(e.id, { y: Math.round((minY + maxY - e.h) / 2) }); break;
      }
    }

    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => {
          const patch = moved.get(e.id);
          return patch ? { ...e, ...patch } as SlideElement : e;
        }),
      })),
      `align:${edge}:${activeIndex}`,
    );
  }, [mutateSlides, activeIndex, selectedElements]);

  /*
   * Spreads the selection so the gaps between elements are equal. Needs three elements: with two
   * there is only one gap and nothing to even out, which is why the toolbar disables it below three.
   *
   * The outermost two stay put and everything between them is repositioned, so distributing never
   * changes how much space the selection occupies. Sorting is by leading edge; ties keep their
   * relative order because `sort` is stable, so overlapping elements do not jump around.
   */
  const distributeSelectedElements = useCallback((axis: "horizontal" | "vertical") => {
    if (selectedElements.length < 3) return;
    const horizontal = axis === "horizontal";
    const ordered = [...selectedElements].sort((a, b) => (horizontal ? a.x - b.x : a.y - b.y));

    const first = ordered[0];
    const last = ordered[ordered.length - 1];
    const span = horizontal
      ? (last.x + last.w) - first.x
      : (last.y + last.h) - first.y;
    const totalSize = ordered.reduce((sum, e) => sum + (horizontal ? e.w : e.h), 0);
    // Negative when the elements overlap more than the span allows; they then stack evenly.
    const gap = (span - totalSize) / (ordered.length - 1);

    const moved = new Map<string, { x?: number; y?: number }>();
    let cursor = horizontal ? first.x : first.y;
    for (const e of ordered) {
      // The endpoints are anchors, not movers.
      if (e.id !== first.id && e.id !== last.id && !e.locked) {
        moved.set(e.id, horizontal ? { x: Math.round(cursor) } : { y: Math.round(cursor) });
      }
      cursor += (horizontal ? e.w : e.h) + gap;
    }
    if (!moved.size) return;

    mutateSlides(
      (s) => s.map((slide, i) => (i !== activeIndex ? slide : {
        ...slide,
        elements: slide.elements.map((e) => {
          const patch = moved.get(e.id);
          return patch ? { ...e, ...patch } as SlideElement : e;
        }),
      })),
      `distribute:${axis}:${activeIndex}`,
    );
  }, [mutateSlides, activeIndex, selectedElements]);

  /** Deletes every slide in `selectedSlideIds`, always leaving at least one. */
  const deleteSelectedSlides = useCallback(() => {
    if (!selectedSlideIds.length) return;
    const removing = new Set(selectedSlideIds);
    const current = draftRef.current;
    const remaining = current.slides.slides.filter((s) => !removing.has(s.id));
    if (!remaining.length) return;
    commit({
      ...current,
      slides: { ...current.slides, slides: remaining },
    });
    setActiveIndex((prev) => Math.min(prev, remaining.length - 1));
    setSelectedSlideIds([]);
  }, [commit, selectedSlideIds]);

  // Delete/Backspace removes the whole element selection, unless focus is in a text field.
  useEffect(() => {
    if (!canEdit || !selectedIds.length) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const editing = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable;
      if (editing) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteSelectedElements();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canEdit, selectedIds, deleteSelectedElements]);

  return {
    draft, slides, activeSlide, activeIndex, setActiveIndex,
    selectedId, setSelectedId, selectedElement,
    selectedIds, selectedElements, toggleSelectedId, selectManyIds,
    selectedSlideIds, setSelectedSlideIds, toggleSelectedSlideId,
    selectAllElements, selectAllSlides, clearSelection,
    deleteSelectedElements, moveSelectedElements, deleteSelectedSlides,
    alignSelectedElements, distributeSelectedElements,
    addSlide, deleteSlide, moveSlide, duplicateSlide, copySlide, cutSlide, pasteSlide,
    slideClipboard,
    setSlideBackground, setAllSlideBackgrounds, setSlideNotes,
    addText, addShape, addLine, addImage, addTable, setTableCellText, setElementText, updateElement, deleteElement, reorderElement, duplicateElement,
    copySelectedElements, cutSelectedElements, pasteElements,
    applyTemplate,
    undo, redo, beginGesture, endGesture,
    canUndo: historyState.canUndo,
    canRedo: historyState.canRedo,
    saveStatus: status, flush, leaseState, canEdit, isLocked,
  };
}
