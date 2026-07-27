import { describe, expect, it } from "vitest";
import { createTemplateDeck, DECK_TEMPLATES } from "./deckTemplates";

describe("deck templates", () => {
  it("offers 35 uniquely named themes", () => {
    expect(DECK_TEMPLATES).toHaveLength(35);
    expect(new Set(DECK_TEMPLATES.map((template) => template.id)).size).toBe(35);
    expect(new Set(DECK_TEMPLATES.map((template) => template.name)).size).toBe(35);
  });

});
