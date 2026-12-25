/**
 * Font families offered anywhere a person can author formatted text.
 *
 * Keep this list deliberately conservative: every family has Cyrillic glyphs
 * and either ships with Windows or has a dependable open-source fallback in
 * the browser. This prevents a Deck or a Document from silently replacing
 * Serbian text with missing-glyph boxes on a classroom projector.
 */
export const EDITOR_FONT_FAMILIES = [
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
  "DejaVu Sans",
] as const;

export type EditorFontFamily = (typeof EDITOR_FONT_FAMILIES)[number];
