import type { TiptapDoc } from "../documents/TiptapContent";

/**
 * Slide deck content model (v1).
 *
 * A deck is a fixed-size canvas of absolutely positioned elements — the Canva model,
 * not a linear text flow. All geometry is stored in DECK COORDINATES (see
 * `DECK_CANVAS_WIDTH`/`HEIGHT`), never in screen pixels: the editor scales the canvas
 * with a CSS transform, and the PDF exporter maps the same coordinates onto a
 * 1920x1080 jsPDF page. That keeps a deck pixel-identical across zoom levels, screen
 * sizes, and export.
 */

/** Deck coordinate space. 16:9 at 1920x1080 — one unit is one "design pixel". */
export const DECK_CANVAS_WIDTH = 1920;
export const DECK_CANVAS_HEIGHT = 1080;

export const DECK_CONTENT_VERSION = 1;

export type ElementType = "text" | "image" | "shape" | "line" | "table";

export type ShapeKind = "rect" | "ellipse" | "triangle" | "arrow";

export interface ElementShadow {
  color: string;
  offsetX: number;
  offsetY: number;
  blur: number;
}

/** Geometry shared by every element. `z` orders within a slide, ascending = on top. */
export interface ElementBase {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees, clockwise, around the element's center. */
  rotation: number;
  z: number;
  /** 0..1; 1 = fully opaque. */
  opacity?: number;
  /** When true the element is visible but not selectable in the editor. */
  locked?: boolean;
  /** Reusable visual depth effect, persisted with the element. */
  shadow?: ElementShadow;
}

/**
 * Rich text inside a box. Reuses the document Tiptap model and passes through the
 * same `sanitizeTiptapDoc()` whitelist, so text elements can never smuggle in an
 * image node or an unknown mark.
 */
export interface TextElement extends ElementBase {
  type: "text";
  content: TiptapDoc;
  /** Vertical placement of the text block inside the box. */
  vAlign?: "top" | "middle" | "bottom";
  /** Unitless line-height applied to the whole text box. */
  lineHeight?: number;
  /** Tracking in deck-coordinate pixels. */
  letterSpacing?: number;
}

/**
 * An image element references a file in the storage service by its `files.id` (UUID);
 * it never carries bytes, and never the provider-internal `storage_key` (that is
 * content-addressed and resolved server-side). The Zod schema accepts only a UUID, so
 * a `data:` URL cannot be persisted — that is what keeps base64 blobs out of the
 * `decks.slides` jsonb column.
 */
export interface ImageElement extends ElementBase {
  type: "image";
  fileId: string;
  /** How the image fills its box. */
  fit?: "cover" | "contain";
  alt?: string;
  /** Rounded corners, in deck-coordinate pixels, matching `ShapeElement`'s field. */
  cornerRadius?: number;
}

export interface ShapeElement extends ElementBase {
  type: "shape";
  shape: ShapeKind;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  /** Rounded corners for rectangular shapes, in deck-coordinate pixels. */
  cornerRadius?: number;
}

export interface LineElement extends ElementBase {
  type: "line";
  stroke?: string;
  strokeWidth?: number;
  /** Arrowheads at either end. */
  startArrow?: boolean;
  endArrow?: boolean;
}

/**
 * A grid of rich-text cells.
 *
 * `cells` is row-major and MUST hold exactly `rows * columns` entries; the renderer indexes it as
 * `cells[row * columns + column]`, so a short array would silently drop the tail of the grid.
 * Column widths are relative weights rather than pixels, so a table keeps its proportions when the
 * element is resized — the same reason deck geometry is stored in design pixels, not screen ones.
 *
 * Cell content reuses the document Tiptap model and passes through the same `sanitizeTiptapDoc()`
 * whitelist as `TextElement`, so a cell cannot smuggle in an image node or an unknown mark either.
 */
export interface TableCellContent {
  content: TiptapDoc;
  /** Cell background; the header/body default applies when unset. */
  fill?: string;
}

export interface TableElement extends ElementBase {
  type: "table";
  rows: number;
  columns: number;
  /** Row-major, length === rows * columns. */
  cells: TableCellContent[];
  /** Relative column weights, length === columns. Normalized at render time. */
  columnWidths?: number[];
  /** When true the first row is styled as a header. */
  headerRow?: boolean;
  borderColor?: string;
  borderWidth?: number;
  /** Padding inside every cell, in deck pixels. */
  cellPadding?: number;
}

export type SlideElement = TextElement | ImageElement | ShapeElement | LineElement | TableElement;

/** Slide background: a flat color or an image already in storage (same `fileId` rule as ImageElement). */
export type SlideBackground =
  | { type: "color"; color: string }
  | { type: "image"; fileId: string; fit?: "cover" | "contain" };

export interface Slide {
  id: string;
  background?: SlideBackground;
  elements: SlideElement[];
  /** Speaker notes — shown in presenter view, never on the projected slide. */
  notes?: string;
}

/**
 * The persisted deck body. `version` is present from v1 so a future format change can
 * migrate on read instead of guessing — decks outlive editor releases.
 */
export interface DeckContent {
  version: number;
  slides: Slide[];
}

/** Theme/config for the whole deck. Persisted as jsonb in `decks.deck_config`. */
export interface DeckConfig {
  /** Deck-wide default background applied to slides without their own. */
  background?: SlideBackground;
  /** Default font family for new text elements; must be one the PDF exporter embeds. */
  fontFamily?: string;
  /** Accent color used by the editor's default shape/text styling. */
  accentColor?: string;
  /** Stable visual-template identifier used by the deck list and design gallery. */
  themeId?: string;
}

export const EMPTY_DECK_CONTENT: DeckContent = { version: DECK_CONTENT_VERSION, slides: [] };
