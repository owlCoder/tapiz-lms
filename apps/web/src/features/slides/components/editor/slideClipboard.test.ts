import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DeckDraft } from "../../hooks";
import type { DeckDto, Slide } from "../../models";
import {
  getSlideClipboard,
  parseSlideClipboardPayload,
  writeSlideClipboard,
} from "./slideClipboard";
import { useDeckSlideOperations } from "./useDeckSlideOperations";

function slide(id: string): Slide {
  return {
    id,
    elements: [{
      id: `${id}-element`,
      type: "shape",
      shape: "rect",
      x: 10,
      y: 20,
      w: 300,
      h: 200,
      rotation: 0,
      z: 0,
    }],
  };
}

function draftWithSlide(value: Slide): DeckDraft {
  return { slides: { version: 1, slides: [value] }, deckConfig: {} };
}

function deck(id: number): DeckDto {
  return { id } as DeckDto;
}

afterEach(() => {
  writeSlideClipboard(null);
});

describe("session slide clipboard", () => {
  it("copies from one deck and pastes a cloned slide into another deck", () => {
    const sourceRef = { current: draftWithSlide(slide("source-slide")) };
    const source = renderHook(() => useDeckSlideOperations({
      deck: deck(101),
      draftRef: sourceRef,
      activeIndex: 0,
      commit: vi.fn(),
      setActiveIndex: vi.fn(),
      setSelectedId: vi.fn(),
      slideClipboard: null,
      selectedSlideIds: [],
      setSelectedSlideIds: vi.fn(),
      setSlideClipboard: writeSlideClipboard,
    }));

    act(() => source.result.current.copySlide(0));
    expect(getSlideClipboard()?.sourceDeckId).toBe(101);

    const targetRef = { current: draftWithSlide(slide("target-slide")) };
    const commit = vi.fn((next: DeckDraft) => {
      targetRef.current = next;
    });
    const target = renderHook(() => useDeckSlideOperations({
      deck: deck(202),
      draftRef: targetRef,
      activeIndex: 0,
      commit,
      setActiveIndex: vi.fn(),
      setSelectedId: vi.fn(),
      slideClipboard: getSlideClipboard(),
      selectedSlideIds: [],
      setSelectedSlideIds: vi.fn(),
      setSlideClipboard: writeSlideClipboard,
    }));

    act(() => target.result.current.pasteSlide(0));

    const pasted = targetRef.current.slides.slides[1];
    expect(commit).toHaveBeenCalledOnce();
    expect(pasted.id).not.toBe("source-slide");
    expect(pasted.elements[0]?.id).not.toBe("source-slide-element");
    expect(pasted.elements[0]).toMatchObject({ type: "shape", shape: "rect" });
    expect(getSlideClipboard()?.mode).toBe("copy");

    source.unmount();
    target.unmount();
  });

  it("rejects malformed, unnamespaced, and unsupported clipboard payloads", () => {
    expect(parseSlideClipboardPayload("not-json")).toBeNull();
    expect(parseSlideClipboardPayload({})).toBeNull();
    expect(parseSlideClipboardPayload(JSON.stringify({
      format: "tapiz/slides-clipboard",
      version: 99,
      kind: "slide",
      mode: "copy",
      sourceDeckId: 1,
      sourceSlideId: "slide-1",
      slide: slide("slide-1"),
    }))).toBeNull();
    expect(parseSlideClipboardPayload({
      format: "tapiz/slides-clipboard",
      version: 1,
      kind: "slide",
      mode: "copy",
      sourceDeckId: 1,
      sourceSlideId: "slide-1",
      slide: { id: "slide-1", elements: [{ type: "unknown" }] },
    })).toBeNull();
    expect(parseSlideClipboardPayload({
      format: "tapiz/slides-clipboard",
      version: 1,
      kind: "slide",
      mode: "copy",
      sourceDeckId: 1,
      sourceSlideId: "different-slide",
      slide: slide("slide-1"),
    })).toBeNull();
    const duplicateElementSlide = slide("slide-1");
    duplicateElementSlide.elements.push(structuredClone(duplicateElementSlide.elements[0]));
    expect(parseSlideClipboardPayload({
      format: "tapiz/slides-clipboard",
      version: 1,
      kind: "slide",
      mode: "copy",
      sourceDeckId: 1,
      sourceSlideId: "slide-1",
      slide: duplicateElementSlide,
    })).toBeNull();
  });

  it("does not turn a cross-deck cut into a copy", () => {
    writeSlideClipboard({
      mode: "cut",
      sourceDeckId: 101,
      sourceSlideId: "source-slide",
      slide: slide("source-slide"),
    });
    const targetRef = { current: draftWithSlide(slide("target-slide")) };
    const target = renderHook(() => useDeckSlideOperations({
      deck: deck(202),
      draftRef: targetRef,
      activeIndex: 0,
      commit: vi.fn(),
      setActiveIndex: vi.fn(),
      setSelectedId: vi.fn(),
      slideClipboard: getSlideClipboard(),
      selectedSlideIds: [],
      setSelectedSlideIds: vi.fn(),
      setSlideClipboard: writeSlideClipboard,
    }));

    act(() => target.result.current.pasteSlide(0));

    expect(targetRef.current.slides.slides).toHaveLength(1);
    expect(getSlideClipboard()?.mode).toBe("cut");
    target.unmount();
  });

  it("clears a cut when its source is deleted through multi-slide deletion", () => {
    writeSlideClipboard({
      mode: "cut",
      sourceDeckId: 101,
      sourceSlideId: "source-slide",
      slide: slide("source-slide"),
    });
    const targetRef = {
      current: {
        slides: {
          version: 1,
          slides: [slide("source-slide"), slide("other-slide")],
        },
        deckConfig: {},
      },
    };
    const target = renderHook(() => useDeckSlideOperations({
      deck: deck(101),
      draftRef: targetRef,
      activeIndex: 0,
      commit: vi.fn((next: DeckDraft) => { targetRef.current = next; }),
      setActiveIndex: vi.fn(),
      setSelectedId: vi.fn(),
      slideClipboard: getSlideClipboard(),
      selectedSlideIds: ["source-slide"],
      setSelectedSlideIds: vi.fn(),
      setSlideClipboard: writeSlideClipboard,
    }));

    act(() => target.result.current.deleteSelectedSlides());

    expect(getSlideClipboard()).toBeNull();
    target.unmount();
  });
});
