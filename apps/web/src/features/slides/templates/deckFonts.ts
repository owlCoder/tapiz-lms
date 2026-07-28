/**
 * Canonical font catalogue for Decks. Single source of truth: the deck template
 * theme type, the toolbar font picker, and the CSS fallback stacks all derive
 * from this list. Do not re-declare font names anywhere else.
 *
 * Cyrillic is a hard requirement. Decks are largely written in Serbian Cyrillic,
 * so every entry here was checked against the Serbian alphabet
 * (АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ + lowercase) by reading the `cmap` table of the
 * shipped font binaries. A family that renders tofu for those glyphs must never
 * be offered, because the failure is silent for the person typing.
 *
 * Availability is stated per entry rather than assumed:
 *  - `bundled`  the app already self-hosts the file, so it renders identically
 *               everywhere (Inter Variable, loaded by `@tapizlabs/ui/fonts`,
 *               including its U+0400-045F Cyrillic subset).
 *  - `system`   preinstalled on Windows and macOS, with a metric-compatible or
 *               near-equivalent open substitute on Linux, reached through the
 *               `stack` fallback chain below.
 *
 * There is deliberately no third "needs downloading" tier. See NOTE at the
 * bottom of this file for why.
 */

/** Font ids are the persisted values. Never rename one: decks store this string. */
export const DECK_FONT_IDS = [
  "Inter Variable",
  "Arial",
  "Segoe UI",
  "Calibri",
  "Verdana",
  "Tahoma",
  "Trebuchet MS",
  "Georgia",
  "Times New Roman",
  "Cambria",
  "Palatino Linotype",
  "Courier New",
  "Consolas",
  "Cascadia Code",
  "Impact",
] as const;

export type DeckFontId = (typeof DECK_FONT_IDS)[number];

export type DeckFontCategory = "sans" | "serif" | "mono" | "display";

/** How the family reaches the user's screen. Both tiers render without a download. */
export type DeckFontAvailability = "bundled" | "system";

export interface DeckFont {
  id: DeckFontId;
  /** Category used to group the picker. */
  category: DeckFontCategory;
  availability: DeckFontAvailability;
  /**
   * Full CSS `font-family` value, including Linux/open substitutes and a generic
   * last resort. Applied wherever the font is actually rendered, so a deck written
   * on Windows still resolves on a Linux projector.
   */
  stack: string;
}

/**
 * Linux/open substitutes are chosen for metric compatibility where one exists
 * (Liberation and Croscore families are metric-compatible with the Microsoft core
 * fonts and carry full Cyrillic), so line breaks stay put across platforms.
 */
export const DECK_FONTS: readonly DeckFont[] = [
  {
    id: "Inter Variable",
    category: "sans",
    availability: "bundled",
    stack: "'Inter Variable', Inter, system-ui, sans-serif",
  },
  {
    id: "Arial",
    category: "sans",
    availability: "system",
    stack: "Arial, 'Liberation Sans', 'Arimo', Helvetica, sans-serif",
  },
  {
    id: "Segoe UI",
    category: "sans",
    availability: "system",
    stack: "'Segoe UI', 'Noto Sans', 'DejaVu Sans', Arial, sans-serif",
  },
  {
    id: "Calibri",
    category: "sans",
    availability: "system",
    stack: "Calibri, Carlito, 'Liberation Sans', Arial, sans-serif",
  },
  {
    id: "Verdana",
    category: "sans",
    availability: "system",
    stack: "Verdana, 'DejaVu Sans', 'Bitstream Vera Sans', Geneva, sans-serif",
  },
  {
    id: "Tahoma",
    category: "sans",
    availability: "system",
    stack: "Tahoma, 'DejaVu Sans Condensed', 'Kalimati', Geneva, sans-serif",
  },
  {
    id: "Trebuchet MS",
    category: "sans",
    availability: "system",
    stack: "'Trebuchet MS', 'DejaVu Sans', 'Fira Sans', Tahoma, sans-serif",
  },
  {
    id: "Georgia",
    category: "serif",
    availability: "system",
    stack: "Georgia, 'Gelasio', 'Liberation Serif', 'Times New Roman', serif",
  },
  {
    id: "Times New Roman",
    category: "serif",
    availability: "system",
    stack: "'Times New Roman', 'Liberation Serif', 'Tinos', Times, serif",
  },
  {
    id: "Cambria",
    category: "serif",
    availability: "system",
    stack: "Cambria, Caladea, 'Liberation Serif', Georgia, serif",
  },
  {
    id: "Palatino Linotype",
    category: "serif",
    availability: "system",
    stack: "'Palatino Linotype', 'Book Antiqua', Palatino, 'P052', 'URW Palladio L', serif",
  },
  {
    id: "Courier New",
    category: "mono",
    availability: "system",
    stack: "'Courier New', 'Liberation Mono', 'Cousine', Courier, monospace",
  },
  {
    id: "Consolas",
    category: "mono",
    availability: "system",
    stack: "Consolas, 'DejaVu Sans Mono', 'Liberation Mono', Menlo, monospace",
  },
  {
    id: "Cascadia Code",
    category: "mono",
    availability: "system",
    stack: "'Cascadia Code', 'Cascadia Mono', 'DejaVu Sans Mono', 'Liberation Mono', monospace",
  },
  {
    id: "Impact",
    category: "display",
    availability: "system",
    stack: "Impact, Haettenschweiler, 'Anton', 'DejaVu Sans Bold', sans-serif",
  },
];

/** Order the picker groups its options in. */
export const DECK_FONT_CATEGORY_ORDER: readonly DeckFontCategory[] = [
  "sans",
  "serif",
  "mono",
  "display",
];

const FONT_BY_ID = new Map<string, DeckFont>(DECK_FONTS.map((font) => [font.id, font]));

/** Fallback when a deck stores a family that is no longer offered. */
export const DEFAULT_DECK_FONT_ID: DeckFontId = "Arial";

export function isDeckFontId(value: string): value is DeckFontId {
  return FONT_BY_ID.has(value);
}

/**
 * Resolves a stored `fontFamily` to a full CSS stack.
 *
 * Backwards compatibility: decks created before this catalogue store bare family
 * names, and one of them ("DejaVu Sans") is no longer offered in the picker. Any
 * unrecognized value is passed through verbatim with a generic fallback appended,
 * so old decks keep rendering in the font they were authored with instead of
 * snapping to the default.
 */
export function deckFontStack(fontFamily: string | undefined): string {
  if (!fontFamily) return FONT_BY_ID.get(DEFAULT_DECK_FONT_ID)!.stack;
  const known = FONT_BY_ID.get(fontFamily);
  if (known) return known.stack;
  return `'${fontFamily.replace(/'/g, "")}', 'DejaVu Sans', sans-serif`;
}

export function deckFontsByCategory(category: DeckFontCategory): readonly DeckFont[] {
  return DECK_FONTS.filter((font) => font.category === category);
}

/*
 * NOTE on self-hosted webfonts.
 *
 * Every family above renders today with zero network cost: Inter Variable is
 * already self-hosted by the design system, and the rest ship with Windows and
 * macOS and resolve to metric-compatible open faces on Linux. Adding families
 * that are NOT preinstalled (Roboto, Source Sans, PT Sans, Fira Sans, and the
 * other usual Cyrillic-capable webfonts) would require self-hosting the woff2
 * files. That is a real cost, not a detail: each family needs Latin + Cyrillic
 * subsets, a new `@font-face` layer, and the deck renderer would have to block on
 * font loading before it can measure text, or slides would reflow after paint.
 *
 * That is out of proportion to widening a font picker, so this catalogue stays
 * system-safe on purpose. If self-hosted display faces are wanted later, add them
 * through the design system's existing `fonts.css` pipeline (which already does
 * per-script subsetting) rather than loading them from the slides feature.
 */
