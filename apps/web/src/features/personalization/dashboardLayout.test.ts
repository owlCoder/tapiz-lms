import { describe, expect, it } from "vitest";
import { moveSection, resolveSectionOrder, resolveShortcutIds } from "./dashboardLayout";

describe("resolveSectionOrder", () => {
  it("keeps the designed order when nothing is stored", () => {
    expect(resolveSectionOrder(["a", "b", "c"], [])).toEqual(["a", "b", "c"]);
  });

  it("applies the stored order and drops sections that no longer exist", () => {
    expect(resolveSectionOrder(["a", "b", "c"], ["c", "gone", "a", "b"])).toEqual(["c", "a", "b"]);
  });

  it("places a newly added section after its designed predecessor", () => {
    expect(resolveSectionOrder(["a", "new", "b", "c"], ["c", "a", "b"])).toEqual(["c", "a", "new", "b"]);
  });

  it("puts a new first section first", () => {
    expect(resolveSectionOrder(["new", "a", "b"], ["b", "a"])).toEqual(["new", "b", "a"]);
  });
});

describe("moveSection", () => {
  it("swaps with the neighbour and stops at the edges", () => {
    expect(moveSection(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
    expect(moveSection(["a", "b", "c"], "a", -1)).toEqual(["a", "b", "c"]);
    expect(moveSection(["a", "b", "c"], "c", 1)).toEqual(["a", "b", "c"]);
  });
});

describe("resolveShortcutIds", () => {
  it("uses defaults until the user chooses, then the user's order", () => {
    expect(resolveShortcutIds(["x", "y", "z"], ["x", "y"], null, 4)).toEqual(["x", "y"]);
    expect(resolveShortcutIds(["x", "y", "z"], ["x", "y"], ["z", "x"], 4)).toEqual(["z", "x"]);
  });

  it("drops shortcuts whose page disappeared and respects the maximum", () => {
    expect(resolveShortcutIds(["x", "y", "z"], [], ["gone", "x", "y", "z"], 2)).toEqual(["x", "y"]);
  });

  it("keeps an explicit empty choice", () => {
    expect(resolveShortcutIds(["x"], ["x"], [], 4)).toEqual([]);
  });
});
