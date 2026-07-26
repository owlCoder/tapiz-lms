import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EMPTY_DECK_CONTENT } from "@tapizlabs/sdk/contracts";
import type { DeckContent, DeckConfig, DeckDto, Slide, SlideElement, ShapeKind } from "../models";
import { newId } from "../models/geometry";
import { useDeckAutosave, useDeckLease, type DeckDraft } from "../hooks";
import { applyThemeToSlides, createTemplateDeck } from "../templates/deckTemplates";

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
  const canEditDeck = deck?.permission === "owner" || deck?.permission === "edit";
  const { state: leaseState, sessionId, canEdit } = useDeckLease(deck?.id ?? null, canEditDeck);

  const [draft, setDraft] = useState<DeckDraft>(() => ({
    slides: (deck?.slides as DeckContent) ?? { ...EMPTY_DECK_CONTENT },
    deckConfig: (deck?.deckConfig as DeckConfig) ?? {},
  }));
  const draftRef = useRef<DeckDraft>(draft);

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [slideClipboard, setSlideClipboard] = useState<SlideClipboard | null>(null);
  const undoStackRef = useRef<DeckDraft[]>([]);
  const redoStackRef = useRef<DeckDraft[]>([]);
  const historyGroupRef = useRef<{ key: string; touchedAt: number } | null>(null);
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });

  const { status, markDirty, flush } = useDeckAutosave(deck?.id ?? null, draftRef, sessionId, canEdit);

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
    setHistoryState({ canUndo: false, canRedo: false });
  }, [deck]);

  const commit = useCallback((next: DeckDraft, coalesceKey?: string) => {
    const now = Date.now();
    const currentGroup = historyGroupRef.current;
    const coalesced = coalesceKey
      && currentGroup?.key === coalesceKey
      && now - currentGroup.touchedAt < 900;
    if (!coalesced) {
      undoStackRef.current = [...undoStackRef.current.slice(-79), structuredClone(draftRef.current)];
    }
    historyGroupRef.current = coalesceKey ? { key: coalesceKey, touchedAt: now } : null;
    redoStackRef.current = [];
    draftRef.current = next;
    setDraft(next);
    setHistoryState({ canUndo: true, canRedo: false });
    markDirty();
  }, [markDirty]);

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
    setSelectedId(null);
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
    setSelectedId(null);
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
  }, [mutateSlides]);

  const deleteSlide = useCallback((index: number) => {
    const deletedId = draftRef.current.slides.slides[index]?.id;
    mutateSlides((s) => (s.length <= 1 ? s : s.filter((_, i) => i !== index)));
    setActiveIndex((i) => Math.max(0, i >= index ? i - 1 : i));
    setSelectedId(null);
    if (deletedId) {
      setSlideClipboard((current) =>
        current?.mode === "cut" && current.sourceSlideId === deletedId ? null : current);
    }
  }, [mutateSlides]);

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
  }, [mutateSlides]);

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
  }, [commit, deck, slideClipboard]);

  const setSlideBackground = useCallback((color: string) => {
    mutateSlides(
      (s) => s.map((slide, i) =>
        i === activeIndex ? { ...slide, background: { type: "color", color } } : slide),
      `background:${activeIndex}`,
    );
  }, [mutateSlides, activeIndex]);

  const setSlideNotes = useCallback((notes: string) => {
    mutateSlides((s) => s.map((slide, i) => (i === activeIndex ? { ...slide, notes } : slide)));
  }, [mutateSlides, activeIndex]);

  // --- element operations ---

  const addElement = useCallback((element: SlideElement) => {
    mutateSlides((s) => s.map((slide, i) =>
      i === activeIndex ? { ...slide, elements: [...slide.elements, element] } : slide));
    setSelectedId(element.id);
  }, [mutateSlides, activeIndex]);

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

  const addLine = useCallback((endArrow = false) => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    addElement({
      id: newId("e"), type: "line",
      x: 400, y: 500, w: 600, h: 40, rotation: 0, z: nextZ(slide),
      stroke: contrastingText(slide), strokeWidth: 4, endArrow,
    } as SlideElement);
  }, [addElement, activeIndex]);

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
  }, [mutateSlides, activeIndex]);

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
  }, [commit]);

  const selectedElement = useMemo(
    () => activeSlide?.elements.find((e) => e.id === selectedId) ?? null,
    [activeSlide, selectedId],
  );

  // Delete/Backspace removes the selected element, unless focus is in a text field.
  useEffect(() => {
    if (!canEdit || !selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const editing = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable;
      if (editing) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteElement(selectedId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canEdit, selectedId, deleteElement]);

  return {
    draft, slides, activeSlide, activeIndex, setActiveIndex,
    selectedId, setSelectedId, selectedElement,
    addSlide, deleteSlide, moveSlide, duplicateSlide, copySlide, cutSlide, pasteSlide,
    slideClipboard,
    setSlideBackground, setSlideNotes,
    addText, addShape, addLine, updateElement, deleteElement, reorderElement, duplicateElement,
    applyTemplate,
    undo, redo,
    canUndo: historyState.canUndo,
    canRedo: historyState.canRedo,
    saveStatus: status, flush, leaseState, canEdit,
  };
}
