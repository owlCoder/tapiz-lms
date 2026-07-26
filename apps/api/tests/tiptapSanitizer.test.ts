import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeTiptapDoc } from "../src/Application/services/documents/tiptapSanitizer";

function documentWithFontSize(fontSize: string) {
  return {
    type: "doc",
    content: [{
      type: "paragraph",
      content: [{
        type: "text",
        text: "Naslov dokumenta",
        marks: [{
          type: "textStyle",
          attrs: { fontSize, fontFamily: "DejaVu Sans" },
        }],
      }],
    }],
  };
}

function sanitizedFontSize(fontSize: string): string | undefined {
  const sanitized = sanitizeTiptapDoc(documentWithFontSize(fontSize));
  return sanitized.content[0]?.content?.[0]?.marks?.[0]?.attrs?.fontSize as string | undefined;
}

test("sanitizeTiptapDoc preserves large document title sizes up to 128px", () => {
  assert.equal(sanitizedFontSize("96px"), "96px");
  assert.equal(sanitizedFontSize("128px"), "128px");
});

test("sanitizeTiptapDoc clamps oversized document text to 128px", () => {
  assert.equal(sanitizedFontSize("240px"), "128px");
});

function documentWithFont(fontFamily: string) {
  return {
    type: "doc",
    content: [{
      type: "paragraph",
      content: [{ type: "text", text: "Проба", marks: [{ type: "textStyle", attrs: { fontFamily } }] }],
    }],
  };
}

function sanitizedFont(fontFamily: string): string | undefined {
  const sanitized = sanitizeTiptapDoc(documentWithFont(fontFamily));
  return sanitized.content[0]?.content?.[0]?.marks?.[0]?.attrs?.fontFamily as string | undefined;
}

/*
 * Guards the mirror between this allowlist and DECK_FONT_IDS in
 * apps/web/src/features/slides/templates/deckFonts.ts. A family the picker
 * offers but the sanitizer drops fails silently for the user: the font applies
 * in the editor and is gone after a reload.
 */
test("sanitizeTiptapDoc keeps every font the deck picker offers", () => {
  const offered = [
    "Inter Variable", "Arial", "Verdana", "Tahoma", "Trebuchet MS", "Georgia",
    "Times New Roman", "Palatino Linotype", "Courier New", "Consolas", "Impact",
  ];
  for (const font of offered) {
    assert.equal(sanitizedFont(font), font, `${font} must survive sanitizing`);
  }
});

test("sanitizeTiptapDoc keeps legacy DejaVu Sans and drops unknown families", () => {
  assert.equal(sanitizedFont("DejaVu Sans"), "DejaVu Sans");
  assert.equal(sanitizedFont("Comic Sans MS"), undefined);
});
