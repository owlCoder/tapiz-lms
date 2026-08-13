import { renderHook, act } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EMPTY_DECK_CONTENT } from "@tapizlabs/sdk/contracts";
import type { DeckDraft } from "../../hooks";
import { useDeckHistory } from "./useDeckHistory";
import { useDeckSelection } from "./useDeckSelection";

function draftWithSlides(count: number): DeckDraft {
  return {
    slides: {
      ...EMPTY_DECK_CONTENT,
      slides: Array.from({ length: count }, (_, index) => ({
        id: `slide-${index + 1}`,
        elements: [],
      })),
    },
    deckConfig: {},
  };
}

describe("slide editor state workflows", () => {
  it("keeps element and slide selection mutually exclusive", () => {
    const { result } = renderHook(() => useDeckSelection());

    act(() => result.current.setSelectedId("element-1"));
    expect(result.current.selectedIds).toEqual(["element-1"]);
    expect(result.current.selectedSlideIds).toEqual([]);

    act(() => result.current.toggleSelectedSlideId("slide-1"));
    expect(result.current.selectedIds).toEqual([]);
    expect(result.current.selectedSlideIds).toEqual(["slide-1"]);

    act(() => result.current.toggleSelectedId("element-2"));
    expect(result.current.selectedIds).toEqual(["element-2"]);
    expect(result.current.selectedSlideIds).toEqual([]);
  });

  it("round-trips a committed edit through undo and redo", () => {
    const initial = draftWithSlides(1);
    const edited = draftWithSlides(2);
    const draftRef = { current: initial };
    const setDraft = vi.fn<(next: DeckDraft) => void>();
    const setSelectedIds = vi.fn();
    const setActiveIndex = vi.fn();
    const markDirty = vi.fn();
    const { result } = renderHook(() => useDeckHistory({
      draftRef,
      setDraft,
      markDirty,
      setSelectedIds,
      setActiveIndex,
    }));

    act(() => result.current.commit(edited));
    expect(result.current.historyState).toEqual({ canUndo: true, canRedo: false });
    expect(draftRef.current).toBe(edited);

    act(() => result.current.undo());
    expect(draftRef.current).toEqual(initial);
    expect(result.current.historyState).toEqual({ canUndo: false, canRedo: true });

    act(() => result.current.redo());
    expect(draftRef.current).toEqual(edited);
    expect(result.current.historyState).toEqual({ canUndo: true, canRedo: false });
    expect(markDirty).toHaveBeenCalledTimes(3);
  });
});
