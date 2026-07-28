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

export type ElementType = "text" | "image" | "shape" | "line";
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

export type SlideElement = TextElement | ImageElement | ShapeElement | LineElement;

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
