import { useSyncExternalStore } from "react";
import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";
import type { Slide, SlideElement } from "../../models";

/**
 * The clipboard deliberately lives only for this browser tab. Slide content can contain course
 * material, so persisting it in localStorage would outlive the editing session unnecessarily.
 */
export const SLIDE_CLIPBOARD_FORMAT = "tapiz/slides-clipboard";
export const SLIDE_CLIPBOARD_VERSION = 1 as const;
const SLIDE_CLIPBOARD_KIND = "slide" as const;
const MAX_ELEMENTS_PER_SLIDE = 100;
const MAX_TABLE_ROWS = 20;
const MAX_TABLE_COLUMNS = 10;
const MAX_ID_LENGTH = 64;
const MAX_NOTES_LENGTH = 10_000;
const COORD_MIN_X = -DECK_CANVAS_WIDTH;
const COORD_MAX_X = DECK_CANVAS_WIDTH * 2;
const COORD_MIN_Y = -DECK_CANVAS_HEIGHT;
const COORD_MAX_Y = DECK_CANVAS_HEIGHT * 2;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export interface SlideClipboard {
  format: typeof SLIDE_CLIPBOARD_FORMAT;
  version: typeof SLIDE_CLIPBOARD_VERSION;
  kind: typeof SLIDE_CLIPBOARD_KIND;
  mode: "copy" | "cut";
  sourceDeckId: number;
  sourceSlideId: string;
  slide: Slide;
}

export interface SlideClipboardInput {
  mode: "copy" | "cut";
  sourceDeckId: number;
  sourceSlideId: string;
  slide: Slide;
}

let snapshot: SlideClipboard | null = null;
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isBoundedString(value: unknown, maxLength = MAX_ID_LENGTH): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength;
}

function isOptionalBoundedString(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.length <= maxLength;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isNumberBetween(value: unknown, min: number, max: number): value is number {
  return isFiniteNumber(value) && value >= min && value <= max;
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value);
}

function isFileId(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function isOptionalBoolean(value: Record<string, unknown>, key: string): boolean {
  return !(key in value) || typeof value[key] === "boolean";
}

function isValidShadow(value: unknown): boolean {
  return isRecord(value)
    && isHexColor(value.color)
    && isNumberBetween(value.offsetX, -200, 200)
    && isNumberBetween(value.offsetY, -200, 200)
    && isNumberBetween(value.blur, 0, 100);
}

function isTiptapDoc(value: unknown): boolean {
  return isRecord(value) && value.type === "doc" && Array.isArray(value.content);
}

function isValidBackground(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  if (value.type === "color") return isHexColor(value.color);
  return value.type === "image" && isFileId(value.fileId)
    && (value.fit === undefined || value.fit === "cover" || value.fit === "contain");
}

function isValidElement(value: unknown): value is SlideElement {
  if (!isRecord(value)
    || !isBoundedString(value.id)
    || !isNumberBetween(value.x, COORD_MIN_X, COORD_MAX_X)
    || !isNumberBetween(value.y, COORD_MIN_Y, COORD_MAX_Y)
    || !isNumberBetween(value.w, 1, COORD_MAX_X)
    || !isNumberBetween(value.h, 1, DECK_CANVAS_HEIGHT * 2)
    || !isNumberBetween(value.rotation, -360, 360)
    || !Number.isInteger(value.z)
    || !isNumberBetween(value.z, 0, 10_000)
    || ("opacity" in value && !isNumberBetween(value.opacity, 0, 1))
    || !isOptionalBoolean(value, "locked")
    || ("shadow" in value && !isValidShadow(value.shadow))) {
    return false;
  }

  switch (value.type) {
    case "text":
      return isTiptapDoc(value.content)
        && (value.vAlign === undefined || value.vAlign === "top" || value.vAlign === "middle"
          || value.vAlign === "bottom")
        && (value.lineHeight === undefined || isNumberBetween(value.lineHeight, 0.65, 3))
        && (value.letterSpacing === undefined || isNumberBetween(value.letterSpacing, -40, 100));
    case "image":
      return isFileId(value.fileId)
        && (value.fit === undefined || value.fit === "cover" || value.fit === "contain")
        && (value.alt === undefined || isOptionalBoundedString(value.alt, 300))
        && (value.cornerRadius === undefined || isNumberBetween(value.cornerRadius, 0, 1000));
    case "shape":
      return (value.shape === "rect"
        || value.shape === "ellipse"
        || value.shape === "triangle"
        || value.shape === "arrow")
        && (value.fill === undefined || value.fill === "transparent" || isHexColor(value.fill))
        && (value.stroke === undefined || isHexColor(value.stroke))
        && (value.strokeWidth === undefined || isNumberBetween(value.strokeWidth, 0, 64))
        && (value.cornerRadius === undefined || isNumberBetween(value.cornerRadius, 0, 1000));
    case "line":
      return (value.stroke === undefined || isHexColor(value.stroke))
        && (value.strokeWidth === undefined || isNumberBetween(value.strokeWidth, 0, 64))
        && isOptionalBoolean(value, "startArrow")
        && isOptionalBoolean(value, "endArrow");
    case "table":
      return isPositiveSafeInteger(value.rows)
        && value.rows <= MAX_TABLE_ROWS
        && isPositiveSafeInteger(value.columns)
        && value.columns <= MAX_TABLE_COLUMNS
        && Array.isArray(value.cells)
        && value.cells.length === value.rows * value.columns
        && value.cells.every((cell) => isRecord(cell)
          && isTiptapDoc(cell.content)
          && (cell.fill === undefined || cell.fill === "transparent" || isHexColor(cell.fill)))
        && (value.columnWidths === undefined
          || (Array.isArray(value.columnWidths)
            && value.columnWidths.length === value.columns
            && value.columnWidths.every((width) => isNumberBetween(width, 0.01, 100))))
        && (value.headerRow === undefined || typeof value.headerRow === "boolean")
        && (value.borderColor === undefined || isHexColor(value.borderColor))
        && (value.borderWidth === undefined || isNumberBetween(value.borderWidth, 0, 32))
        && (value.cellPadding === undefined || isNumberBetween(value.cellPadding, 0, 200));
    default:
      return false;
  }
}

function isValidSlide(value: unknown): value is Slide {
  if (!isRecord(value)
    || !isBoundedString(value.id)
    || !isValidBackground(value.background)
    || !Array.isArray(value.elements)
    || value.elements.length > MAX_ELEMENTS_PER_SLIDE
    || !value.elements.every(isValidElement)
    || (value.notes !== undefined
      && (typeof value.notes !== "string" || value.notes.length > MAX_NOTES_LENGTH))) {
    return false;
  }
  const ids = new Set<string>();
  return value.elements.every((element) => {
    if (ids.has(element.id)) return false;
    ids.add(element.id);
    return true;
  });
}

/** Parses a namespaced/versioned payload without allowing malformed data into the editor. */
export function parseSlideClipboardPayload(value: unknown): SlideClipboard | null {
  let candidate = value;
  if (typeof candidate === "string") {
    try {
      candidate = JSON.parse(candidate) as unknown;
    } catch {
      return null;
    }
  }

  if (!isRecord(candidate)
    || candidate.format !== SLIDE_CLIPBOARD_FORMAT
    || candidate.version !== SLIDE_CLIPBOARD_VERSION
    || candidate.kind !== SLIDE_CLIPBOARD_KIND
    || (candidate.mode !== "copy" && candidate.mode !== "cut")
    || !isBoundedString(candidate.sourceSlideId)
    || !isValidSlide(candidate.slide)
    || candidate.sourceSlideId !== candidate.slide.id) {
    return null;
  }
  const sourceDeckId = candidate.sourceDeckId;
  if (!isPositiveSafeInteger(sourceDeckId)) return null;

  try {
    return {
      format: SLIDE_CLIPBOARD_FORMAT,
      version: SLIDE_CLIPBOARD_VERSION,
      kind: SLIDE_CLIPBOARD_KIND,
      mode: candidate.mode,
      sourceDeckId,
      sourceSlideId: candidate.sourceSlideId,
      slide: structuredClone(candidate.slide),
    };
  } catch {
    return null;
  }
}

function notify() {
  for (const listener of listeners) listener();
}

/** Stores only validated, cloned data; callers treat the returned snapshot as read-only. */
export function writeSlideClipboard(value: SlideClipboardInput | null): boolean {
  if (value === null) {
    snapshot = null;
    notify();
    return true;
  }

  const next = parseSlideClipboardPayload({
    ...value,
    format: SLIDE_CLIPBOARD_FORMAT,
    version: SLIDE_CLIPBOARD_VERSION,
    kind: SLIDE_CLIPBOARD_KIND,
  });
  if (!next) return false;
  snapshot = next;
  notify();
  return true;
}

export function getSlideClipboard(): SlideClipboard | null {
  return snapshot;
}

export function useSlideClipboard(): SlideClipboard | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSlideClipboard,
    getSlideClipboard,
  );
}
