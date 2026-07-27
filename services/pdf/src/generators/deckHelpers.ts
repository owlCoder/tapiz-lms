import type { jsPDF } from "jspdf";
import { FONT } from "../helpers/pdf";
import type { RGB } from "../core/colors";
import type { DeckTextElement } from "../schemas/deck.schema";

/**
 * Deck-export helpers: colour/geometry conversion and Tiptap flattening.
 *
 * The deck canvas is a fixed 1920x1080 "deck unit" space (see `DeckContent.ts`), so the whole
 * export is one linear scale: `deck units -> page millimetres`. Everything here works in deck
 * units and leaves the single conversion to the generator's `u()`.
 */

/** One deck unit expressed in mm on a 16:9 page 338.7mm wide (A4 landscape width). */
export const DECK_W = 1920;
export const DECK_H = 1080;
export const PAGE_W_MM = 338.7;
export const PAGE_H_MM = (PAGE_W_MM * DECK_H) / DECK_W;
export const UNIT = PAGE_W_MM / DECK_W;

/** Deck units -> mm. */
export function u(deckUnits: number): number {
  return deckUnits * UNIT;
}

/**
 * `#rgb`/`#rrggbb` -> RGB triple. Returns `null` for `transparent` and for anything that isn't a
 * hex colour, so callers can skip painting rather than falling back to a wrong colour.
 */
export function hexToRgb(hex: string | undefined): RGB | null {
  if (!hex || hex === "transparent") return null;
  const value = hex.trim();
  const short = /^#([0-9a-fA-F]{3})$/.exec(value);
  if (short) {
    const [r, g, b] = short[1].split("");
    return [parseInt(r + r, 16), parseInt(g + g, 16), parseInt(b + b, 16)];
  }
  const full = /^#([0-9a-fA-F]{6})$/.exec(value);
  if (!full) return null;
  return [
    parseInt(full[1].slice(0, 2), 16),
    parseInt(full[1].slice(2, 4), 16),
    parseInt(full[1].slice(4, 6), 16),
  ];
}

/**
 * Font mapping: every deck family renders in the embedded DejaVu Sans.
 *
 * The editor offers 11 families (`apps/web/src/features/slides/templates/deckFonts.ts`:
 * Inter Variable, Arial, Verdana, Tahoma, Trebuchet MS, Georgia, Times New Roman, Palatino
 * Linotype, Courier New, Consolas, Impact). None of them is embeddable here — this service
 * bundles only DejaVu Sans/Bold/Oblique (`assets/dejavuFonts.ts`), and jsPDF's built-in core
 * fonts (Helvetica/Times/Courier) are WinAnsi-encoded, so they render Cyrillic as tofu.
 *
 * Decks are written largely in Serbian Cyrillic, which makes a serif- or mono-shaped
 * substitution the wrong trade: matching the letterform while dropping the letters is a worse
 * export than matching the letters in one consistent sans. Mapping everything to the one face
 * with verified Cyrillic + Latin Extended-A coverage keeps the text correct and the spacing
 * predictable. Widening this means adding embeddable faces to `assets/`, not switching to a
 * core font.
 */
export function deckFont(_fontFamily: string | undefined): string {
  return FONT;
}

export interface DeckTextRun {
  text: string;
  bold: boolean;
  italic: boolean;
  /** Deck-unit font size (the editor writes `fontSize: "54px"`, i.e. deck units). */
  fontSize: number;
  color: RGB;
  fontFamily: string;
}

export interface DeckTextLine {
  runs: DeckTextRun[];
  align: "left" | "center" | "right" | "justify";
  /** Extra leading before this line, in deck units, for the gap between blocks. */
  spaceBefore: number;
  /** List bullet/marker rendered before the first run, already resolved to a string. */
  marker?: string;
}

interface TiptapMarkLike { type?: string; attrs?: Record<string, unknown> }
interface TiptapNodeLike {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: TiptapMarkLike[];
  content?: unknown[];
}

const DEFAULT_TEXT_COLOR: RGB = [23, 19, 33];
const DEFAULT_FONT_SIZE = 40;
const HEADING_SIZES: Record<number, number> = { 1: 72, 2: 56, 3: 44 };
const BLOCK_GAP = 8;

/** `"54px"` / `54` / `"54"` -> `54`. Anything unparseable falls back to the inherited size. */
function parseFontSize(raw: unknown, inherited: number): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw !== "string") return inherited;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : inherited;
}

function alignOf(node: TiptapNodeLike): DeckTextLine["align"] {
  const raw = node.attrs?.textAlign;
  if (raw === "center" || raw === "right" || raw === "justify") return raw;
  return "left";
}

/**
 * Flattens a Tiptap doc into styled runs grouped per block. Text layout in a deck is
 * box-relative (each element is its own absolutely positioned box), so unlike the document
 * exporter there is no page flow here — the generator wraps and vertically aligns whatever
 * this returns inside one element box.
 */
export function flattenTiptap(element: DeckTextElement): DeckTextLine[] {
  const doc = element.content as TiptapNodeLike;
  const blocks: DeckTextLine[] = [];
  const nodes = Array.isArray(doc?.content) ? (doc.content as TiptapNodeLike[]) : [];

  const walkBlock = (node: TiptapNodeLike, baseSize: number, marker?: string): void => {
    if (!node || typeof node !== "object") return;

    switch (node.type) {
      case "bulletList": {
        const items = (node.content ?? []) as TiptapNodeLike[];
        for (const item of items) walkBlock(item, baseSize, "•  ");
        return;
      }
      case "orderedList": {
        const items = (node.content ?? []) as TiptapNodeLike[];
        items.forEach((item, index) => walkBlock(item, baseSize, `${index + 1}.  `));
        return;
      }
      case "listItem": {
        const children = (node.content ?? []) as TiptapNodeLike[];
        children.forEach((child, index) => walkBlock(child, baseSize, index === 0 ? marker : "    "));
        return;
      }
      default:
        break;
    }

    const size = node.type === "heading"
      ? HEADING_SIZES[Number(node.attrs?.level ?? 1)] ?? HEADING_SIZES[1]
      : baseSize;

    const runs: DeckTextRun[] = [];
    collectRuns((node.content ?? []) as TiptapNodeLike[], runs, {
      bold: node.type === "heading",
      italic: false,
      fontSize: size,
      color: DEFAULT_TEXT_COLOR,
      fontFamily: FONT,
    });

    blocks.push({
      runs,
      align: alignOf(node),
      spaceBefore: blocks.length === 0 ? 0 : BLOCK_GAP,
      marker,
    });
  };

  for (const node of nodes) walkBlock(node, DEFAULT_FONT_SIZE);
  return blocks;
}

type InheritedRunStyle = Omit<DeckTextRun, "text">;

function collectRuns(nodes: TiptapNodeLike[], out: DeckTextRun[], inherited: InheritedRunStyle): void {
  for (const node of nodes) {
    if (!node || typeof node !== "object") continue;

    if (node.type === "hardBreak") {
      out.push({ ...inherited, text: "\n" });
      continue;
    }

    if (node.type === "text") {
      const style: InheritedRunStyle = { ...inherited };
      for (const mark of node.marks ?? []) {
        if (mark.type === "bold") style.bold = true;
        else if (mark.type === "italic") style.italic = true;
        else if (mark.type === "textStyle") {
          const color = hexToRgb(typeof mark.attrs?.color === "string" ? mark.attrs.color : undefined);
          if (color) style.color = color;
          style.fontSize = parseFontSize(mark.attrs?.fontSize, style.fontSize);
          if (typeof mark.attrs?.fontFamily === "string") style.fontFamily = deckFont(mark.attrs.fontFamily);
        }
      }
      if (node.text) out.push({ ...style, text: node.text });
      continue;
    }

    collectRuns((node.content ?? []) as TiptapNodeLike[], out, inherited);
  }
}

/**
 * Measures a run's width in deck units. jsPDF measures in the document's unit (mm here), so the
 * font size is set in mm-equivalent points and the result converted back to deck units.
 */
export function runWidth(doc: jsPDF, run: DeckTextRun, letterSpacing: number): number {
  doc.setFont(run.fontFamily, run.bold ? "bold" : run.italic ? "italic" : "normal");
  doc.setFontSize(u(run.fontSize) * (72 / 25.4));
  const width = doc.getTextWidth(run.text) / UNIT;
  return width + letterSpacing * run.text.length;
}
