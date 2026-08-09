import { describe, expect, it } from "vitest";
import { createTemplateDeck, DECK_TEMPLATES } from "./deckTemplates";
import { findContrastIssues } from "./lessonContrast";
import type { TextElement } from "../models";

function contrast(left: string, right: string): number {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255);
    const [r, g, b] = channels.map((value) =>
      value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = luminance(left);
  const b = luminance(right);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function textBoxRequirement(element: TextElement): number {
  const paragraphs = element.content.content ?? [];
  const firstText = paragraphs
    .flatMap((paragraph) => paragraph.content ?? [])
    .find((node) => node.type === "text");
  const style = firstText?.marks?.find((mark) => mark.type === "textStyle");
  const size = Number.parseFloat(String(style?.attrs?.fontSize));
  if (!Number.isFinite(size) || size <= 0) return 0;

  const font = String(style?.attrs?.fontFamily ?? "Arial");
  const isCode = /^(Consolas|Courier New|Cascadia Code)$/i.test(font);
  // Deliberately err slightly high. The templates use Cyrillic copy in several
  // lessons, whose average glyph width is greater than the Latin source used
  // during authoring; a smaller estimate would miss exactly the last-line crop
  // this check exists to catch.
  const advance = isCode ? 0.64 : 0.58;
  const lineHeight = element.lineHeight ?? 1.16;
  const lines = paragraphs.reduce((total, paragraph) => {
    const value = (paragraph.content ?? [])
      .map((node) => node.type === "text" ? node.text ?? "" : "")
      .join("");
    const words = value.split(/\s+/).filter(Boolean);
    if (!words.length) return total + 1;
    let used = 0;
    let paragraphLines = 1;
    for (const word of words) {
      const wordWidth = word.length * size * advance;
      const gap = used === 0 ? 0 : size * advance;
      if (used > 0 && used + gap + wordWidth > element.w) {
        paragraphLines += 1;
        used = wordWidth;
      } else {
        used += gap + wordWidth;
      }
    }
    return total + paragraphLines;
  }, 0);
  const paragraphGaps = isCode ? 0 : Math.max(0, paragraphs.length - 1) * size * 0.38;
  return Math.ceil(lines * size * lineHeight + paragraphGaps + size * 0.12);
}

describe("deck templates", () => {
  it("offers 71 uniquely named themes", () => {
    expect(DECK_TEMPLATES).toHaveLength(71);
    expect(new Set(DECK_TEMPLATES.map((template) => template.id)).size).toBe(71);
    expect(new Set(DECK_TEMPLATES.map((template) => template.name)).size).toBe(71);
  });

});
