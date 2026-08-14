import { useEffect, type MutableRefObject } from "react";

interface UseSlidesWorkspaceShortcutsOptions {
  hasDeck: boolean;
  canEdit: boolean;
  presenting: boolean;
  createOpen: boolean;
  galleryOpen: boolean;
  activeIndex: number;
  selectedElementCount: number;
  selectedSlideCount: number;
  hasSelectedElement: boolean;
  hasElementClipboard: boolean;
  hasSlideClipboard: boolean;
  slidesLength: number;
  lastPointerRegionRef: MutableRefObject<"canvas" | "other">;
  undo: () => void;
  redo: () => void;
  setFindOpen: (open: boolean) => void;
  duplicateSlide: (index: number) => void;
  flush: () => void | Promise<void>;
  selectAllElements: () => void;
  selectAllSlides: () => void;
  copySelectedElements: () => void;
  copySlide: (index: number) => void;
  cutSelectedElements: () => void;
  cutSlide: (index: number) => void;
  pasteElements: () => void;
  pasteSlide: (index: number) => void;
  deleteSelectedSlides: () => void;
  deleteSlideAnimated: (index: number) => void;
  clearSelection: () => void;
}

/** Installs the deck-wide keyboard commands while the editable workspace is active. */
export function useSlidesWorkspaceShortcuts({
  hasDeck,
  canEdit,
  presenting,
  createOpen,
  galleryOpen,
  activeIndex,
  selectedElementCount,
  selectedSlideCount,
  hasSelectedElement,
  hasElementClipboard,
  hasSlideClipboard,
  slidesLength,
  lastPointerRegionRef,
  undo,
  redo,
  setFindOpen,
  duplicateSlide,
  flush,
  selectAllElements,
  selectAllSlides,
  copySelectedElements,
  copySlide,
  cutSelectedElements,
  cutSlide,
  pasteElements,
  pasteSlide,
  deleteSelectedSlides,
  deleteSlideAnimated,
  clearSelection,
}: UseSlidesWorkspaceShortcutsOptions) {
  useEffect(() => {
    if (!hasDeck || !canEdit || presenting || createOpen || galleryOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      // KeyboardEvent targets can be Window or another EventTarget, neither of which has the
      // HTMLElement APIs used below.
      const target = event.target instanceof HTMLElement ? event.target : null;
      const isTextEditing = target?.isContentEditable
        || target?.tagName === "INPUT"
        || target?.tagName === "TEXTAREA"
        || target?.tagName === "SELECT";
      const modifier = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (modifier && key === "z") {
        event.preventDefault();
        if (!isTextEditing) {
          if (event.shiftKey) redo();
          else undo();
        }
        return;
      }

      if (modifier && key === "y") {
        event.preventDefault();
        if (!isTextEditing) redo();
        return;
      }

      // Ctrl+F opens deck-wide find, replacing the browser's own find — which would only search
      // the DOM of the slide currently on screen, not the rest of the deck.
      if (modifier && key === "f") {
        event.preventDefault();
        setFindOpen(true);
        return;
      }

      if (modifier && key === "d") {
        event.preventDefault();
        if (!isTextEditing) duplicateSlide(activeIndex);
        return;
      }

      /*
       * Ctrl/Cmd+S flushes the autosave instead of opening the browser's "save page" dialog. It
       * stays active while editing text, so the shortcut works mid-typing as users expect.
       *
       * The default is suppressed even when the deck is read-only: returning early let the browser
       * offer to download the page as HTML, which is never the intent behind Ctrl+S in an editor.
       */
      if (modifier && key === "s") {
        event.preventDefault();
        if (canEdit) void flush();
        return;
      }

      /*
       * Ctrl+A never falls through to the browser's "select all text" here.
       * While editing text it stays native (select all text in that box);
       * otherwise it selects the slide's elements when the canvas is the
       * active region, and every slide when it is not.
       */
      const inCanvas = target?.closest("[data-slide-canvas-region]") !== null
        || lastPointerRegionRef.current === "canvas";

      if (modifier && key === "a") {
        if (isTextEditing) return;
        event.preventDefault();
        if (inCanvas) selectAllElements();
        else selectAllSlides();
        return;
      }

      if (isTextEditing) return;

      // With elements selected, clipboard keys act on the elements; otherwise
      // they act on the slide. Element copy/paste spans decks.
      const elementsSelected = selectedElementCount > 0;

      if (modifier && key === "c") {
        event.preventDefault();
        if (elementsSelected) copySelectedElements();
        else copySlide(activeIndex);
      } else if (modifier && key === "x") {
        event.preventDefault();
        if (elementsSelected) cutSelectedElements();
        else cutSlide(activeIndex);
      } else if (modifier && key === "v") {
        event.preventDefault();
        // The existing element clipboard wins on the canvas, even after Ctrl+X cleared the
        // selection. Without one, a copied slide must still paste from the canvas.
        if (inCanvas && hasElementClipboard) pasteElements();
        else if (hasSlideClipboard) pasteSlide(activeIndex);
        else pasteElements();
      } else if (
        (event.key === "Delete" || event.key === "Backspace")
        && !hasSelectedElement
      ) {
        event.preventDefault();
        // A multi-slide selection wins over the "delete the active slide" path;
        // element deletion is handled inside the editor manager.
        if (selectedSlideCount > 1) deleteSelectedSlides();
        else if (slidesLength > 1) deleteSlideAnimated(activeIndex);
      } else if (event.key === "Escape") {
        clearSelection();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    hasDeck,
    canEdit,
    presenting,
    createOpen,
    galleryOpen,
    activeIndex,
    selectedElementCount,
    selectedSlideCount,
    hasSelectedElement,
    hasElementClipboard,
    hasSlideClipboard,
    slidesLength,
    lastPointerRegionRef,
    undo,
    redo,
    setFindOpen,
    duplicateSlide,
    flush,
    selectAllElements,
    selectAllSlides,
    copySelectedElements,
    copySlide,
    cutSelectedElements,
    cutSlide,
    pasteElements,
    pasteSlide,
    deleteSelectedSlides,
    deleteSlideAnimated,
    clearSelection,
  ]);
}
