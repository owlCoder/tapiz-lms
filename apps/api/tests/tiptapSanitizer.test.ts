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
