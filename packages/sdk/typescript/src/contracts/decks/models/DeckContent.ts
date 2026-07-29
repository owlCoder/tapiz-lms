import type { TiptapDoc } from "../../documents/models/DocumentContent";

/**
 * Slide deck content model (v1) — the wire mirror of the API's
 * `Domain/dto/decks/DeckContent.ts`. Duplicated rather than imported because the SDK is a
 * standalone published package; keep the two in sync when either changes.
 *
 * All geometry is in DECK COORDINATES (1920x1080 design pixels), never screen pixels, so a
 * deck renders identically at any zoom level and maps 1:1 onto the PDF export page.
 */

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

export interface ElementBase {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees, clockwise, around the element's center. */
  rotation: number;
  z: number;
  opacity?: number;
  locked?: boolean;
  shadow?: ElementShadow;
}

export interface TextElement extends ElementBase {
  type: "text";
  content: TiptapDoc;
  vAlign?: "top" | "middle" | "bottom";
  lineHeight?: number;
  letterSpacing?: number;
}

/** `fileId` is a storage-service file UUID — never a `data:` URL or raw bytes. */
export interface ImageElement extends ElementBase {
  type: "image";
  fileId: string;
  fit?: "cover" | "contain";
  alt?: string;
  /** Corner rounding in deck pixels, matching `ShapeElement`'s field of the same name. */
  cornerRadius?: number;
}

export interface ShapeElement extends ElementBase {
  type: "shape";
  shape: ShapeKind;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  cornerRadius?: number;
}

export interface LineElement extends ElementBase {
  type: "line";
  stroke?: string;
  strokeWidth?: number;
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
 * Cell content reuses the document Tiptap model and the same `sanitizeTiptapDoc()` whitelist as
 * `TextElement`, so a cell cannot smuggle in an image node or an unknown mark either.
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

export type SlideBackground =
  | { type: "color"; color: string }
  | { type: "image"; fileId: string; fit?: "cover" | "contain" };

export interface Slide {
  id: string;
  background?: SlideBackground;
  elements: SlideElement[];
  /** Speaker notes — presenter view only, never projected. */
  notes?: string;
}

export interface DeckContent {
  version: number;
  slides: Slide[];
}

export interface DeckConfig {
  background?: SlideBackground;
  fontFamily?: string;
  accentColor?: string;
  themeId?: string;
}

export const EMPTY_DECK_CONTENT: DeckContent = { version: DECK_CONTENT_VERSION, slides: [] };
