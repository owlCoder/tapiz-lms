import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeDeckContent } from "../src/Application/services/decks/deckSanitizer";
import type { DeckContent } from "../src/Domain/dto/decks/DeckContent";

const element = (over: Record<string, unknown> = {}) => ({
  id: "e1", x: 0, y: 0, w: 100, h: 50, rotation: 0, z: 0, ...over,
});

test("sanitizeDeckContent: a non-deck input degrades to an empty deck", () => {
  assert.deepEqual(sanitizeDeckContent(undefined), { version: 1, slides: [] });
  assert.deepEqual(sanitizeDeckContent({}), { version: 1, slides: [] });
  assert.deepEqual(sanitizeDeckContent({ slides: "nope" }), { version: 1, slides: [] });
});

test("sanitizeDeckContent: an image node inside a text element is stripped", () => {
  const input = {
    version: 1,
    slides: [{
      id: "s1",
      elements: [element({
        type: "text",
        content: {
          type: "doc",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "zdravo" }] },
            { type: "image", attrs: { src: "data:image/png;base64,AAAA" } },
          ],
        },
      })],
    }],
  };

  const out = sanitizeDeckContent(input) as DeckContent;
  const text = out.slides[0].elements[0] as { content: { content: { type: string }[] } };
  assert.equal(text.content.content.length, 1);
  assert.equal(text.content.content[0].type, "paragraph");
});

test("sanitizeDeckContent: geometry and non-text elements pass through untouched", () => {
  const image = element({ id: "e2", type: "image", fileId: "3f8a1e2c-1b4d-4c9a-9f2e-7a6b5c4d3e2f", x: 42 });
  const out = sanitizeDeckContent({ version: 1, slides: [{ id: "s1", elements: [image] }] }) as DeckContent;
  assert.deepEqual(out.slides[0].elements[0], image);
});

test("sanitizeDeckContent: display font sizes are preserved up to the Decks 320px limit", () => {
  const input = {
    version: 1,
    slides: [{
      id: "s1",
      elements: [element({
        type: "text",
        content: {
          type: "doc",
          content: [{
            type: "paragraph",
            content: [{
              type: "text",
              text: "Veliki naslov",
              marks: [{ type: "textStyle", attrs: { fontSize: "230px", fontFamily: "Arial" } }],
            }],
          }],
        },
      })],
    }],
  };

  const out = sanitizeDeckContent(input) as DeckContent;
  const text = out.slides[0].elements[0] as {
    content: { content: Array<{ content?: Array<{ marks?: Array<{ attrs?: { fontSize?: string } }> }> }> };
  };
  assert.equal(text.content.content[0]?.content?.[0]?.marks?.[0]?.attrs?.fontSize, "230px");
});

test("sanitizeDeckContent: version is normalized to the current content version", () => {
  const out = sanitizeDeckContent({ version: 99, slides: [] }) as DeckContent;
  assert.equal(out.version, 1);
});

test("sanitizeDeckContent: a slide with a non-array elements field degrades to no elements", () => {
  const out = sanitizeDeckContent({ version: 1, slides: [{ id: "s1", elements: null }] }) as DeckContent;
  assert.deepEqual(out.slides[0].elements, []);
});
