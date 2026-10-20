import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { usePendingSelection } from "./usePendingSelection";

describe("usePendingSelection", () => {
  it("never keeps a student who is no longer listed", () => {
    const { result, rerender } = renderHook(({ ids }) => usePendingSelection(ids), { initialProps: { ids: [1, 2, 3] } });
    act(() => result.current.toggleAll());
    expect(result.current.selectedIds).toEqual([1, 2, 3]);
    rerender({ ids: [1, 3] });
    expect(result.current.selectedIds).toEqual([1, 3]);
    act(() => result.current.toggle(3));
    expect(result.current.selectedIds).toEqual([1]);
    act(() => result.current.clear());
    expect(result.current.selectedIds).toEqual([]);
  });
});
