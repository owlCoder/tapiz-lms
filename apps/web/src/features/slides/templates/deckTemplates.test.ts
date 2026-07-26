import { describe, expect, it } from "vitest";
import { createTemplateDeck, DECK_TEMPLATES } from "./deckTemplates";

describe("deck templates", () => {
  it("offers 30 uniquely named themes", () => {
    expect(DECK_TEMPLATES).toHaveLength(30);
    expect(new Set(DECK_TEMPLATES.map((template) => template.id)).size).toBe(30);
    expect(new Set(DECK_TEMPLATES.map((template) => template.name)).size).toBe(30);
  });

  it("builds editable starter slides for every theme and the full featured lesson", () => {
    for (const template of DECK_TEMPLATES) {
      const deck = createTemplateDeck(template.id);
      expect(deck.slides).toHaveLength(template.id === "mint-signal" ? 29 : 5);
      expect(deck.slides.every((slide) => slide.elements.length > 0)).toBe(true);
      expect(deck.deckConfig.fontFamily).toBe(template.fontFamily);
      expect(deck.deckConfig.accentColor).toBe(template.palette.accent);
    }
  });

  it("keeps subject names out of user-facing template names", () => {
    const forbidden = ["oib", "kriptograf", "autentifik", "autoriz", "owasp", "audit"];
    for (const template of DECK_TEMPLATES) {
      const normalized = template.name.toLocaleLowerCase();
      expect(forbidden.some((word) => normalized.includes(word))).toBe(false);
    }
  });
});
