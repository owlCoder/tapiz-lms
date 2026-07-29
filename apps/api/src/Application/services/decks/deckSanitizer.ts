import type { DeckContent, Slide, SlideElement } from "../../../Domain/dto/decks/DeckContent";
import { DECK_CONTENT_VERSION, EMPTY_DECK_CONTENT } from "../../../Domain/dto/decks/DeckContent";
import { sanitizeTiptapDoc } from "../documents/tiptapSanitizer";

/**
 * Second line of defense behind `deckContentSchema`.
 *
 * Zod already guarantees the deck's SHAPE (strict objects, no `data:` URLs, geometry in
 * range). What it deliberately does not check is the inside of a text element's Tiptap
 * document — that field is `passthrough()` because Tiptap JSON carries node-specific
 * keys. This pass runs each text element through the same node/mark whitelist documents
 * use, so a text box cannot smuggle in an image node, a script-bearing mark, or a CSS
 * color function.
 *
 * Runs on every persist. Cost is proportional to text volume, which the 2 MB deck cap
 * already bounds.
 */
export function sanitizeDeckContent(input: unknown): DeckContent {
  const deck = input as Partial<DeckContent> | undefined;
  if (!deck || !Array.isArray(deck.slides)) return { ...EMPTY_DECK_CONTENT };

  return {
    version: DECK_CONTENT_VERSION,
    slides: deck.slides.map(sanitizeSlide),
  };
}

function sanitizeSlide(slide: Slide): Slide {
  return {
    ...slide,
    elements: Array.isArray(slide.elements) ? slide.elements.map(sanitizeElement) : [],
  };
}

function sanitizeElement(element: SlideElement): SlideElement {
  if (element.type === "text") {
    return { ...element, content: sanitizeTiptapDoc(element.content, { fontSizeMax: 320 }) };
  }
  // Every table cell holds a Tiptap document too, so each one needs the same whitelist pass a
  // text element gets — otherwise a table would be the one way to store unsanitized rich text.
  if (element.type === "table") {
    return {
      ...element,
      cells: element.cells.map((cell) => ({
        ...cell,
        content: sanitizeTiptapDoc(cell.content, { fontSizeMax: 320 }),
      })),
    };
  }
  return element;
}
