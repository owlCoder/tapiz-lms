import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import type { DeckDraft } from "../../hooks";
import type { DeckDto, Slide } from "../../models";
import { newId } from "../../models/geometry";
import {
  getSlideClipboard,
  type SlideClipboard,
  writeSlideClipboard,
} from "./slideClipboard";

export type { SlideClipboard } from "./slideClipboard";

interface UseDeckSlideOperationsOptions {
  deck: DeckDto | null;
  draftRef: MutableRefObject<DeckDraft>;
  activeIndex: number;
  commit: (next: DeckDraft, coalesceKey?: string) => void;
  setActiveIndex: Dispatch<SetStateAction<number>>;
  setSelectedId: (id: string | null) => void;
  slideClipboard: SlideClipboard | null;
  selectedSlideIds: string[];
  setSelectedSlideIds: Dispatch<SetStateAction<string[]>>;
  setSlideClipboard: (value: SlideClipboard | null) => void;
}

export function emptySlide(background = "#ffffff"): Slide {
  return { id: newId("s"), background: { type: "color", color: background }, elements: [] };
}

function cloneSlide(source: Slide): Slide {
  const cloned = structuredClone(source);
  return {
    ...cloned,
    id: newId("s"),
    elements: cloned.elements.map((element) => ({
      ...element,
      id: newId("e"),
    })),
  };
}

export function useDeckSlideOperations({
  deck,
  draftRef,
  activeIndex,
  commit,
  setActiveIndex,
  setSelectedId,
  slideClipboard,
  selectedSlideIds,
  setSelectedSlideIds,
  setSlideClipboard,
}: UseDeckSlideOperationsOptions) {
  const mutateSlides = useCallback((
    fn: (slides: Slide[]) => Slide[],
    coalesceKey?: string,
  ) => {
    const current = draftRef.current;
    commit(
      { ...current, slides: { ...current.slides, slides: fn(current.slides.slides) } },
      coalesceKey,
    );
  }, [commit, draftRef]);

  const addSlide = useCallback(() => {
    const currentDraft = draftRef.current;
    const current = currentDraft.slides.slides;
    const defaultBackground = currentDraft.deckConfig.background?.type === "color"
      ? currentDraft.deckConfig.background.color
      : "#ffffff";
    mutateSlides((s) => [...s, emptySlide(defaultBackground)]);
    setActiveIndex(current.length);
    setSelectedId(null);
  }, [draftRef, mutateSlides, setActiveIndex, setSelectedId]);

  const deleteSlide = useCallback((index: number) => {
    const deletedId = draftRef.current.slides.slides[index]?.id;
    mutateSlides((s) => (s.length <= 1 ? s : s.filter((_, i) => i !== index)));
    setActiveIndex((i) => Math.max(0, i >= index ? i - 1 : i));
    setSelectedId(null);
    if (deletedId) {
      const currentClipboard = getSlideClipboard();
      if (currentClipboard?.mode === "cut"
        && currentClipboard.sourceDeckId === deck?.id
        && currentClipboard.sourceSlideId === deletedId) {
        setSlideClipboard(null);
      }
    }
  }, [deck, draftRef, mutateSlides, setActiveIndex, setSelectedId, setSlideClipboard]);

  const moveSlide = useCallback((from: number, to: number) => {
    mutateSlides((s) => {
      if (to < 0 || to >= s.length) return s;
      const next = [...s];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setActiveIndex(to);
  }, [mutateSlides, setActiveIndex]);

  const duplicateSlide = useCallback((index: number) => {
    const source = draftRef.current.slides.slides[index];
    if (!source) return;
    const copy = cloneSlide(source);
    mutateSlides((items) => [...items.slice(0, index + 1), copy, ...items.slice(index + 1)]);
    setActiveIndex(index + 1);
    setSelectedId(null);
  }, [draftRef, mutateSlides, setActiveIndex, setSelectedId]);

  const copySlide = useCallback((index: number) => {
    const source = draftRef.current.slides.slides[index];
    if (!source || !deck) return;
    writeSlideClipboard({
      mode: "copy",
      sourceDeckId: deck.id,
      sourceSlideId: source.id,
      slide: structuredClone(source),
    });
  }, [deck, draftRef]);

  const cutSlide = useCallback((index: number) => {
    const source = draftRef.current.slides.slides[index];
    if (!source || !deck) return;
    writeSlideClipboard({
      mode: "cut",
      sourceDeckId: deck.id,
      sourceSlideId: source.id,
      slide: structuredClone(source),
    });
  }, [deck, draftRef]);

  const pasteSlide = useCallback((afterIndex: number) => {
    if (!slideClipboard || !deck) return;
    // A cut is a move, so it must never silently become a cross-deck copy. Copy is the explicit
    // operation for moving slide content between decks.
    if (slideClipboard.mode === "cut" && slideClipboard.sourceDeckId !== deck.id) return;
    const current = draftRef.current;
    const items = current.slides.slides;
    const safeAfterIndex = Math.max(0, Math.min(afterIndex, items.length - 1));

    if (slideClipboard.mode === "cut") {
      const sourceIndex = items.findIndex((item) => item.id === slideClipboard.sourceSlideId);
      if (sourceIndex < 0) {
        // The source was removed through another deletion path; never turn a stale cut into a copy.
        setSlideClipboard(null);
        return;
      }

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
  }, [commit, deck, draftRef, setActiveIndex, setSelectedId, setSlideClipboard, slideClipboard]);

  const setSlideBackground = useCallback((color: string) => {
    mutateSlides(
      (s) => s.map((slide, i) =>
        i === activeIndex ? { ...slide, background: { type: "color", color } } : slide),
      `background:${activeIndex}`,
    );
  }, [activeIndex, mutateSlides]);

  const setAllSlideBackgrounds = useCallback((color: string) => {
    mutateSlides(
      (s) => s.map((slide) => ({ ...slide, background: { type: "color" as const, color } })),
      `background:all:${color}`,
    );
  }, [mutateSlides]);

  const setSlideNotes = useCallback((notes: string) => {
    mutateSlides((s) => s.map((slide, i) => (i === activeIndex ? { ...slide, notes } : slide)));
  }, [activeIndex, mutateSlides]);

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
    const currentClipboard = getSlideClipboard();
    if (currentClipboard?.mode === "cut"
      && currentClipboard.sourceDeckId === deck?.id
      && removing.has(currentClipboard.sourceSlideId)) {
      setSlideClipboard(null);
    }
  }, [commit, deck, draftRef, selectedSlideIds, setActiveIndex, setSelectedSlideIds, setSlideClipboard]);

  return {
    mutateSlides,
    addSlide,
    deleteSlide,
    moveSlide,
    duplicateSlide,
    copySlide,
    cutSlide,
    pasteSlide,
    slideClipboard,
    setSlideBackground,
    setAllSlideBackgrounds,
    setSlideNotes,
    deleteSelectedSlides,
  };
}
