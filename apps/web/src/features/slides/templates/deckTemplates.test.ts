import { describe, expect, it } from "vitest";
import { createTemplateDeck, DECK_TEMPLATES } from "./deckTemplates";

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

describe("deck templates", () => {
  it("offers 61 uniquely named themes", () => {
    expect(DECK_TEMPLATES).toHaveLength(61);
    expect(new Set(DECK_TEMPLATES.map((template) => template.id)).size).toBe(61);
    expect(new Set(DECK_TEMPLATES.map((template) => template.name)).size).toBe(61);
  });

  it("builds editable starter slides for every theme", () => {
    for (const template of DECK_TEMPLATES) {
      const deck = createTemplateDeck(template.id);
      expect(deck.slides).toHaveLength(8);
      expect(deck.slides.every((slide) => slide.elements.length > 0)).toBe(true);
      expect(deck.deckConfig.fontFamily).toBe(template.fontFamily);
      expect(deck.deckConfig.accentColor).toBe(template.palette.accent);
    }
  });

  it("keeps all 30 new theme palettes readable on their core surfaces", () => {
    const additions = DECK_TEMPLATES.filter((template) =>
      [
        "ocean-signal", "ember-focus", "forest-studio", "solar-ink", "lavender-pulse",
        "aurora-lecture", "atlas-classroom", "cedar-seminar", "formula-blue", "library-burgundy",
        "nordic-fog", "linen-note", "graphite-air", "pearl-grid", "olive-margin",
        "memphis-bloom", "neon-papaya", "indigo-collage", "retro-citrus", "rose-quartz",
        "boardroom-teal", "copper-strategy", "slate-brief", "market-violet", "horizon-gold",
        "quantum-lime", "circuit-amber", "arctic-code", "infra-violet", "data-coral",
      ].includes(template.id),
    );
    expect(additions).toHaveLength(30);

    for (const theme of additions) {
      const { background, surface, soft, secondary, ink, muted } = theme.palette;
      for (const tone of [background, surface, soft, secondary]) {
        expect(contrast(ink, tone), `${theme.id}: ink on ${tone}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(muted, background), `${theme.id}: muted on background`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
