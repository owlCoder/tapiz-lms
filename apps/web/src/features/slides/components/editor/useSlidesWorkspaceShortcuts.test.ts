import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useSlidesWorkspaceShortcuts } from "./useSlidesWorkspaceShortcuts";

describe("slide workspace shortcuts", () => {
  it("prevents the browser bookmark shortcut and duplicates the active slide on Ctrl+D", () => {
    const duplicateSlide = vi.fn();
    const { unmount } = renderHook(() => useSlidesWorkspaceShortcuts({
      hasDeck: true,
      canEdit: true,
      presenting: false,
      createOpen: false,
      galleryOpen: false,
      activeIndex: 3,
      selectedElementCount: 0,
      selectedSlideCount: 0,
      hasSelectedElement: false,
      hasElementClipboard: false,
      hasSlideClipboard: false,
      slidesLength: 4,
      lastPointerRegionRef: { current: "other" },
      undo: vi.fn(),
      redo: vi.fn(),
      setFindOpen: vi.fn(),
      duplicateSlide,
      flush: vi.fn(),
      selectAllElements: vi.fn(),
      selectAllSlides: vi.fn(),
      copySelectedElements: vi.fn(),
      copySlide: vi.fn(),
      cutSelectedElements: vi.fn(),
      cutSlide: vi.fn(),
      pasteElements: vi.fn(),
      pasteSlide: vi.fn(),
      deleteSelectedSlides: vi.fn(),
      deleteSlideAnimated: vi.fn(),
      clearSelection: vi.fn(),
    }));

    const event = new KeyboardEvent("keydown", {
      key: "d",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(duplicateSlide).toHaveBeenCalledTimes(1);
    expect(duplicateSlide).toHaveBeenCalledWith(3);
    unmount();
  });

  it("pastes a slide from the canvas when no element selection is active", () => {
    const pasteSlide = vi.fn();
    const pasteElements = vi.fn();
    const { unmount } = renderHook(() => useSlidesWorkspaceShortcuts({
      hasDeck: true,
      canEdit: true,
      presenting: false,
      createOpen: false,
      galleryOpen: false,
      activeIndex: 2,
      selectedElementCount: 0,
      selectedSlideCount: 0,
      hasSelectedElement: false,
      hasElementClipboard: false,
      hasSlideClipboard: true,
      slidesLength: 4,
      lastPointerRegionRef: { current: "canvas" },
      undo: vi.fn(),
      redo: vi.fn(),
      setFindOpen: vi.fn(),
      duplicateSlide: vi.fn(),
      flush: vi.fn(),
      selectAllElements: vi.fn(),
      selectAllSlides: vi.fn(),
      copySelectedElements: vi.fn(),
      copySlide: vi.fn(),
      cutSelectedElements: vi.fn(),
      cutSlide: vi.fn(),
      pasteElements,
      pasteSlide,
      deleteSelectedSlides: vi.fn(),
      deleteSlideAnimated: vi.fn(),
      clearSelection: vi.fn(),
    }));

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "v", ctrlKey: true, cancelable: true }));

    expect(pasteSlide).toHaveBeenCalledWith(2);
    expect(pasteElements).not.toHaveBeenCalled();
    unmount();
  });

  it("keeps the element clipboard ahead of the slide clipboard for a canvas selection", () => {
    const pasteSlide = vi.fn();
    const pasteElements = vi.fn();
    const { unmount } = renderHook(() => useSlidesWorkspaceShortcuts({
      hasDeck: true,
      canEdit: true,
      presenting: false,
      createOpen: false,
      galleryOpen: false,
      activeIndex: 2,
      selectedElementCount: 1,
      selectedSlideCount: 0,
      hasSelectedElement: true,
      hasElementClipboard: true,
      hasSlideClipboard: true,
      slidesLength: 4,
      lastPointerRegionRef: { current: "canvas" },
      undo: vi.fn(),
      redo: vi.fn(),
      setFindOpen: vi.fn(),
      duplicateSlide: vi.fn(),
      flush: vi.fn(),
      selectAllElements: vi.fn(),
      selectAllSlides: vi.fn(),
      copySelectedElements: vi.fn(),
      copySlide: vi.fn(),
      cutSelectedElements: vi.fn(),
      cutSlide: vi.fn(),
      pasteElements,
      pasteSlide,
      deleteSelectedSlides: vi.fn(),
      deleteSlideAnimated: vi.fn(),
      clearSelection: vi.fn(),
    }));

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "v", ctrlKey: true, cancelable: true }));

    expect(pasteElements).toHaveBeenCalledOnce();
    expect(pasteSlide).not.toHaveBeenCalled();
    unmount();
  });
});
