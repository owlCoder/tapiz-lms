import { describe, expect, it } from "vitest";
import { createTemplateDeck, DECK_TEMPLATES } from "./deckTemplates";

describe("deck templates", () => {
  it("offers 31 uniquely named themes", () => {
    expect(DECK_TEMPLATES).toHaveLength(31);
    expect(new Set(DECK_TEMPLATES.map((template) => template.id)).size).toBe(31);
    expect(new Set(DECK_TEMPLATES.map((template) => template.name)).size).toBe(31);
  });

  it("builds editable starter slides for every theme and the full featured lesson", () => {
    for (const template of DECK_TEMPLATES) {
      const deck = createTemplateDeck(template.id);
      const expected = template.id === "mint-signal" ? 29 : template.id === "cobalt-cipher" ? 27 : 8;
      expect(deck.slides).toHaveLength(expected);
      expect(deck.slides.every((slide) => slide.elements.length > 0)).toBe(true);
      expect(deck.deckConfig.fontFamily).toBe(template.fontFamily);
      expect(deck.deckConfig.accentColor).toBe(template.palette.accent);
    }
  });

  it("never transliterates English technical terms, in any casing", () => {
    // Section labels and kickers are rendered through `.toUpperCase()` before the
    // transliterator sees them. A case-sensitive token match let "THREAT MODELING"
    // through and letter-mapped it into "ТХРЕАТ МОДЕЛИНГ".
    const deck = createTemplateDeck("mint-signal");
    const text = deck.slides
      .flatMap((slide) => slide.elements)
      .filter((element) => element.type === "text")
      .map((element) => JSON.stringify(element.content))
      .join(" ");

    for (const mangled of ["ТХРЕАТ", "МОДЕЛИНГ", "КсСС", "такеовер", "Апеx", "Апекс"]) {
      expect(text).not.toContain(mangled);
    }
    for (const kept of ["Threat modeling", "STRIDE", "XSS", "API", "JWT", "black-box"]) {
      expect(text).toContain(kept);
    }
  });

  it("does not leave Latin fragments inside transliterated Serbian words", () => {
    // Case-insensitive matching without word boundaries let short acronyms match
    // inside ordinary words: "DoS" in "dosta", "API" in "papirom".
    const text = createTemplateDeck("mint-signal")
      .slides.flatMap((slide) => slide.elements)
      .filter((element) => element.type === "text")
      .map((element) => JSON.stringify(element.content))
      .join(" ");

    for (const fragment of ["dosта", "пapiром", "wеб"]) {
      expect(text).not.toContain(fragment);
    }
  });

  it("keeps the Tapiz brand out of the retired ApexPay naming", () => {
    const text = createTemplateDeck("mint-signal")
      .slides.flatMap((slide) => slide.elements)
      .filter((element) => element.type === "text")
      .map((element) => JSON.stringify(element.content))
      .join(" ");

    expect(text).not.toContain("ApexPay");
    expect(text).toContain("Tapiz");
  });

  it("keeps cryptographic terms in Latin on the cipher lesson", () => {
    // These are not ordinary words: letter-mapping them produced headings like
    // "ТЛС И ПКИ" and "САЛТ И ПЕППЕР", which read as nonsense in Serbian.
    const text = createTemplateDeck("cobalt-cipher")
      .slides.flatMap((slide) => slide.elements)
      .filter((element) => element.type === "text")
      .map((element) => JSON.stringify(element.content))
      .join(" ");

    for (const kept of ["bcrypt", "argon2", "TLS", "PKI", "AES", "RSA", "ECC", "JWT", "salt", "pepper"]) {
      expect(text).toContain(kept);
    }
    for (const mangled of ["ТЛС", "ПКИ", "САЛТ", "ПЕППЕР", "АЕС", "бцрypt", "ЦХЕЦКЛИСТ"]) {
      expect(text).not.toContain(mangled);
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
