import { describe, expect, it } from "vitest";
import { documentStats } from "./documentStats";

describe("documentStats", () => {
  it("counts paragraphs and sentences without headings or empty lines", () => {
    const blocks = [
      { heading: true, text: "Uvod" },
      { heading: false, text: "Prva. Druga?! Treća" },
      { heading: false, text: "  " },
      { heading: false, text: "Bez tačke" },
    ];

    expect(documentStats(blocks, 450)).toEqual({ words: 450, paragraphs: 2, sentences: 3, minutes: 2 });
  });

  it("never reports less than a minute of reading", () => {
    expect(documentStats([], 0).minutes).toBe(1);
  });
});
