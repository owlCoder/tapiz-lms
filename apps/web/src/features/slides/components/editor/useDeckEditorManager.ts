import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EMPTY_DECK_CONTENT } from "@tapizlabs/sdk/contracts";
import type { DeckContent, DeckConfig, DeckDto } from "../../models";
import { useDeckAutosave, useDeckLease, type DeckDraft } from "../../hooks";
import { useDeckElementOperations, useElementClipboard } from "./useDeckElementOperations";
import { useDeckHistory } from "./useDeckHistory";
import { useDeckSelection } from "./useDeckSelection";
import { emptySlide, useDeckSlideOperations } from "./useDeckSlideOperations";
import { useSlideClipboard, writeSlideClipboard } from "./slideClipboard";

export type { ElementAlign } from "./useDeckElementOperations";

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
  const {
    selectedId,
    selectedIds,
    setSelectedIds,
    selectedSlideIds,
    setSelectedSlideIds,
    setSelectedId,
    toggleSelectedId,
    selectManyIds,
    toggleSelectedSlideId,
  } = useDeckSelection();
  const slideClipboard = useSlideClipboard();
  const hasElementClipboard = useElementClipboard();

  const { status, markDirty, flush } = useDeckAutosave(deck?.id ?? null, draftRef, sessionId, canEdit);
  const {
    historyState,
    commit,
    beginGesture,
    endGesture,
    undo,
    redo,
    reset: resetHistory,
  } = useDeckHistory({
    draftRef,
    setDraft,
    markDirty,
    setSelectedIds,
    setActiveIndex,
  });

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
    resetHistory();
  }, [deck, resetHistory, setSelectedId]);

  const slides = draft.slides.slides;
  const activeSlide = slides[activeIndex] ?? null;

  const slideOperations = useDeckSlideOperations({
    deck,
    draftRef,
    activeIndex,
    commit,
    setActiveIndex,
    setSelectedId,
    slideClipboard,
    selectedSlideIds,
    setSelectedSlideIds,
    setSlideClipboard: writeSlideClipboard,
  });

  const {
    addSlide, deleteSlide, moveSlide, duplicateSlide, copySlide, cutSlide, pasteSlide,
    setSlideBackground, setAllSlideBackgrounds, setSlideNotes, deleteSelectedSlides,
  } = slideOperations;
  const { mutateSlides } = slideOperations;

  const selectedElement = useMemo(
    () => activeSlide?.elements.find((e) => e.id === selectedId) ?? null,
    [activeSlide, selectedId],
  );

  const selectedElements = useMemo(
    () => (activeSlide?.elements ?? []).filter((e) => selectedIds.includes(e.id)),
    [activeSlide, selectedIds],
  );

  const elementOperations = useDeckElementOperations({
    draftRef,
    activeIndex,
    commit,
    mutateSlides,
    setActiveIndex,
    setSelectedId,
    selectedIds,
    setSelectedIds,
    selectedElements,
  });
  const { deleteSelectedElements } = elementOperations;

  /** Ctrl+A inside a slide: every element on the current slide. */
  const selectAllElements = useCallback(() => {
    const slide = draftRef.current.slides.slides[activeIndex];
    if (!slide) return;
    setSelectedSlideIds([]);
    setSelectedIds(slide.elements.map((e) => e.id));
  }, [activeIndex, setSelectedIds, setSelectedSlideIds]);

  /** Ctrl+A outside a slide: every slide in the deck. */
  const selectAllSlides = useCallback(() => {
    setSelectedIds([]);
    setSelectedSlideIds(draftRef.current.slides.slides.map((s) => s.id));
  }, [setSelectedIds, setSelectedSlideIds]);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setSelectedSlideIds([]);
  }, [setSelectedIds, setSelectedSlideIds]);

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
    deleteSelectedElements: elementOperations.deleteSelectedElements,
    moveSelectedElements: elementOperations.moveSelectedElements,
    deleteSelectedSlides,
    alignSelectedElements: elementOperations.alignSelectedElements,
    distributeSelectedElements: elementOperations.distributeSelectedElements,
    addSlide, deleteSlide, moveSlide, duplicateSlide, copySlide, cutSlide, pasteSlide,
    slideClipboard,
    hasElementClipboard,
    setSlideBackground, setAllSlideBackgrounds, setSlideNotes,
    addText: elementOperations.addText,
    addShape: elementOperations.addShape,
    addLine: elementOperations.addLine,
    addImage: elementOperations.addImage,
    addTable: elementOperations.addTable,
    setTableCellText: elementOperations.setTableCellText,
    setElementText: elementOperations.setElementText,
    updateElement: elementOperations.updateElement,
    deleteElement: elementOperations.deleteElement,
    reorderElement: elementOperations.reorderElement,
    duplicateElement: elementOperations.duplicateElement,
    copySelectedElements: elementOperations.copySelectedElements,
    cutSelectedElements: elementOperations.cutSelectedElements,
    pasteElements: elementOperations.pasteElements,
    applyTemplate: elementOperations.applyTemplate,
    undo, redo, beginGesture, endGesture,
    canUndo: historyState.canUndo,
    canRedo: historyState.canRedo,
    saveStatus: status, flush, leaseState, canEdit, isLocked,
  };
}
