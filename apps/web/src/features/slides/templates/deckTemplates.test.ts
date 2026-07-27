import { describe, expect, it } from "vitest";
import { createTemplateDeck, DECK_TEMPLATES } from "./deckTemplates";

describe("deck templates", () => {
  it("offers 33 uniquely named themes", () => {
    expect(DECK_TEMPLATES).toHaveLength(33);
    expect(new Set(DECK_TEMPLATES.map((template) => template.id)).size).toBe(33);
    expect(new Set(DECK_TEMPLATES.map((template) => template.name)).size).toBe(33);
  });

});
