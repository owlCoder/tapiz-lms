import type { DeckContent, SlideBackground } from "./DeckContent";

/**
 * What a deck export needs and nothing more: the slide body plus the title used for the
 * filename, and the deck-wide background fallback. Deliberately not `DeckDto` — sharing,
 * lease and ownership fields have no place in a render payload leaving the API.
 */
export interface DeckExportDto {
  title: string;
  content: DeckContent;
  defaultBackground?: SlideBackground;
}
