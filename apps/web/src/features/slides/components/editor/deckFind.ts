import type { Slide } from "../../models";
import { tableCellText, textOf } from "./textElementFormat";

/** One occurrence of the search term, located precisely enough to jump to and rewrite. */
export interface DeckMatch {
  slideIndex: number;
  elementId: string;
  /** Set only for table elements; the row-major cell holding the match. */
  cellIndex?: number;
  /** Full current text of the element (or cell), used to build the replacement. */
  text: string;
}

/**
 * Finds every occurrence of `term` across the deck's text and table elements.
 *
 * An element can contain the term several times; each occurrence is one entry, so the counter and
 * "replace" step through them the way a document search does rather than jumping element to element.
 */
export function findDeckMatches(
  slides: Slide[],
  term: string,
  caseSensitive: boolean,
): DeckMatch[] {
  if (!term) return [];
  const needle = caseSensitive ? term : term.toLowerCase();
  const matches: DeckMatch[] = [];

  const push = (slideIndex: number, elementId: string, text: string, cellIndex?: number) => {
    const haystack = caseSensitive ? text : text.toLowerCase();
    let index = haystack.indexOf(needle);
    while (index !== -1) {
      matches.push({ slideIndex, elementId, cellIndex, text });
      index = haystack.indexOf(needle, index + needle.length);
    }
  };

  slides.forEach((slide, slideIndex) => {
    for (const element of slide.elements) {
      if (element.type === "text") {
        push(slideIndex, element.id, textOf(element));
      } else if (element.type === "table") {
        element.cells.forEach((_, cellIndex) => {
          push(slideIndex, element.id, tableCellText(element, cellIndex), cellIndex);
        });
      }
    }
  });

  return matches;
}

/** Replaces every occurrence of `term` in `text`, honouring the case-sensitivity flag. */
export function replaceAllInText(
  text: string,
  term: string,
  replacement: string,
  caseSensitive: boolean,
): string {
  if (!term) return text;
  // Built by scan rather than RegExp so the term needs no escaping - a search for "c++" or "a.b"
  // must match literally, which a naively-built pattern would not do.
  const haystack = caseSensitive ? text : text.toLowerCase();
  const needle = caseSensitive ? term : term.toLowerCase();

  let out = "";
  let cursor = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    out += text.slice(cursor, index) + replacement;
    cursor = index + needle.length;
    index = haystack.indexOf(needle, cursor);
  }
  return out + text.slice(cursor);
}
