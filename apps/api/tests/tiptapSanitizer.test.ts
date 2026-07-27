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

// --- inline images -----------------------------------------------------------

const IMG_ID = "3f8a1e2c-1b4d-4c9a-9f2e-7a6b5c4d3e2f";

function docWithImage(attrs: Record<string, unknown>) {
  return { type: "doc", content: [{ type: "image", attrs }] };
}

function sanitizedImage(attrs: Record<string, unknown>) {
  return sanitizeTiptapDoc(docWithImage(attrs)).content[0];
}

test("sanitizeTiptapDoc keeps an image node carrying a valid storage fileId", () => {
  const node = sanitizedImage({ fileId: IMG_ID, width: 60, alt: "Dijagram" });
  assert.equal(node?.type, "image");
  assert.equal(node?.attrs?.fileId, IMG_ID);
  assert.equal(node?.attrs?.width, 60);
  assert.equal(node?.attrs?.alt, "Dijagram");
});

/*
 * The core storage guarantee: content may reference an image but never carry one. A data: URL in
 * `src` is exactly how document jsonb would balloon (and how TOAST churn multiplies), so the node
 * must be dropped, not stored with the src stripped off.
 */
test("sanitizeTiptapDoc drops an image whose only source is a data: URL", () => {
  const node = sanitizedImage({ src: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==" });
  assert.equal(node, undefined);
});

test("sanitizeTiptapDoc drops an image pointing at a remote URL", () => {
  assert.equal(sanitizedImage({ src: "https://evil.example/tracker.png" }), undefined);
});

test("sanitizeTiptapDoc never preserves a src attr even alongside a valid fileId", () => {
  const node = sanitizedImage({ fileId: IMG_ID, src: "https://evil.example/tracker.png" });
  assert.equal(node?.attrs?.fileId, IMG_ID);
  assert.equal(node?.attrs?.src, undefined);
});

test("sanitizeTiptapDoc drops an image with a malformed fileId", () => {
  assert.equal(sanitizedImage({ fileId: "not-a-uuid" }), undefined);
  assert.equal(sanitizedImage({ fileId: "../../etc/passwd" }), undefined);
  assert.equal(sanitizedImage({}), undefined);
});

test("sanitizeTiptapDoc clamps image width to a sane percentage", () => {
  assert.equal(sanitizedImage({ fileId: IMG_ID, width: 5000 })?.attrs?.width, 100);
  // Non-positive or unparsable widths fall back to "unset" (renders full width).
  assert.equal(sanitizedImage({ fileId: IMG_ID, width: 0 })?.attrs?.width, undefined);
  assert.equal(sanitizedImage({ fileId: IMG_ID, width: "wide" })?.attrs?.width, undefined);
});
