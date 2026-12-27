import { describe, expect, it } from "vitest";
import { excerptBlocks } from "./excerpt";

const text = (value: string) => ({ type: "text", text: value });
const paragraph = (value: string) => ({ type: "paragraph", content: value ? [text(value)] : [] });

describe("excerptBlocks", () => {
  it("keeps headings, text, list items and table rows in order, skipping empty lines", () => {
    const doc = {
      type: "doc" as const,
      content: [
        { type: "heading", content: [text("Plan")] },
        paragraph(""),
        paragraph("Uvod"),
        { type: "bulletList", content: [{ type: "listItem", content: [paragraph("prva")] }] },
        { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [paragraph("a")] }, { type: "tableCell", content: [paragraph("b")] }] }] },
        { type: "image" },
      ],
    };

    expect(excerptBlocks(doc)).toEqual([
      { kind: "heading", text: "Plan" },
      { kind: "text", text: "Uvod" },
      { kind: "item", text: "prva" },
      { kind: "row", text: "a · b" },
      { kind: "image", text: "" },
    ]);
  });

  it("stops at the limit and survives a missing body", () => {
    const doc = { type: "doc" as const, content: [paragraph("1"), paragraph("2"), paragraph("3")] };
    expect(excerptBlocks(doc, 2)).toHaveLength(2);
    expect(excerptBlocks(undefined)).toEqual([]);
  });
});
