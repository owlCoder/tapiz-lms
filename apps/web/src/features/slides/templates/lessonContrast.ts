import type { ShapeElement, Slide, TextElement } from "../models";

type RGB = [number, number, number];

interface LessonPalette {
  background: string;
  ink: string;
}

export interface ContrastIssue {
  text: string;
  ratio: number;
  foreground: string;
  background: string;
}

const PROJECTOR_CONTRAST = 4.5;

function parseHex(value: string): RGB | null {
  if (!value.startsWith("#")) return null;
  const hex = value.slice(1);
  const full = hex.length === 3 ? [...hex].map((part) => part + part).join("") : hex;
  if (full.length !== 6) return null;
  return [0, 2, 4].map((index) => Number.parseInt(full.slice(index, index + 2), 16)) as RGB;
}

function rgbToHex(color: RGB): string {
  return `#${color.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

function blend(top: RGB, bottom: RGB, opacity = 1): RGB {
  return top.map((channel, index) => channel * opacity + bottom[index] * (1 - opacity)) as RGB;
}

function luminance(color: RGB): number {
  const [r, g, b] = color.map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(left: string, right: string): number {
  const a = parseHex(left);
  const b = parseHex(right);
  if (!a || !b) return Number.POSITIVE_INFINITY;
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function shapeContains(shape: ShapeElement, px: number, py: number): boolean {
  const cx = shape.x + shape.w / 2;
  const cy = shape.y + shape.h / 2;
  const radians = -(shape.rotation ?? 0) * Math.PI / 180;
  const dx = px - cx;
  const dy = py - cy;
  const x = dx * Math.cos(radians) - dy * Math.sin(radians) + cx;
  const y = dx * Math.sin(radians) + dy * Math.cos(radians) + cy;
  if (shape.shape === "ellipse") {
    const nx = (x - cx) / (shape.w / 2);
    const ny = (y - cy) / (shape.h / 2);
    return nx * nx + ny * ny <= 1;
  }
  return x >= shape.x && x <= shape.x + shape.w && y >= shape.y && y <= shape.y + shape.h;
}

function backgroundAtTextCenter(slide: Slide, text: TextElement): string {
  const slideBackground = slide.background;
  let result = parseHex(
    slideBackground?.type === "color" ? slideBackground.color : "#ffffff",
  ) ?? [255, 255, 255];
  const px = text.x + text.w / 2;
  const py = text.y + text.h / 2;
  const textZ = text.z ?? 0;
  const shapes = slide.elements
    .filter((element): element is ShapeElement => element.type === "shape")
    .filter((shape) => (shape.z ?? 0) < textZ)
    .sort((left, right) => (left.z ?? 0) - (right.z ?? 0));
  for (const shape of shapes) {
    const fill = shape.fill ? parseHex(shape.fill) : null;
    if (fill && shapeContains(shape, px, py)) {
      result = blend(fill, result, shape.opacity ?? 1);
    }
  }
  return rgbToHex(result);
}

function textValue(element: TextElement): string {
  const values: string[] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const typed = node as { text?: string; content?: unknown[] };
    if (typed.text) values.push(typed.text);
    for (const child of typed.content ?? []) walk(child);
  };
  walk(element.content);
  return values.join(" ").replace(/\s+/g, " ").trim();
}

function textColor(element: TextElement): string | null {
  let color: string | null = null;
  const walk = (node: unknown): void => {
    if (color || !node || typeof node !== "object") return;
    const typed = node as {
      marks?: Array<{ type?: string; attrs?: { color?: string } }>;
      content?: unknown[];
    };
    const value = typed.marks?.find((mark) => mark.type === "textStyle")?.attrs?.color;
    if (value) color = value;
    for (const child of typed.content ?? []) walk(child);
  };
  walk(element.content);
  return color;
}

function recolor(element: TextElement, color: string): TextElement {
  const content = structuredClone(element.content) as TextElement["content"];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const typed = node as {
      marks?: Array<{ type?: string; attrs?: Record<string, unknown> }>;
      content?: unknown[];
    };
    for (const mark of typed.marks ?? []) {
      if (mark.type === "textStyle") mark.attrs = { ...mark.attrs, color };
    }
    for (const child of typed.content ?? []) walk(child);
  };
  walk(content);
  return { ...element, content };
}

/**
 * Projectors flatten subtle color differences, so every meaningful text item
 * must retain 4.5:1 contrast against the shape directly below its centre.
 * Existing colors are preserved when they pass. When they do not, the helper
 * chooses the theme's dark ink or light canvas color, whichever is safer.
 */
export function ensureLessonContrast(slide: Slide, palette: LessonPalette): Slide {
  return {
    ...slide,
    elements: slide.elements.map((element) => {
      if (element.type !== "text" || (element.opacity ?? 1) < 0.8) return element;
      const value = textValue(element);
      const current = textColor(element);
      if (!current || !/[\p{L}\p{N}]/u.test(value)) return element;
      const background = backgroundAtTextCenter(slide, element);
      if (contrastRatio(current, background) >= PROJECTOR_CONTRAST) return element;
      const replacement = [palette.ink, palette.background]
        .map((color) => ({ color, ratio: contrastRatio(color, background) }))
        .sort((left, right) => right.ratio - left.ratio)[0];
      return replacement.ratio > contrastRatio(current, background)
        ? recolor(element, replacement.color)
        : element;
    }),
  };
}

export function findContrastIssues(slide: Slide): ContrastIssue[] {
  return slide.elements.flatMap((element) => {
    if (element.type !== "text" || (element.opacity ?? 1) < 0.8) return [];
    const text = textValue(element);
    const foreground = textColor(element);
    if (!foreground || !/[\p{L}\p{N}]/u.test(text)) return [];
    const background = backgroundAtTextCenter(slide, element);
    const ratio = contrastRatio(foreground, background);
    return ratio + 0.01 < PROJECTOR_CONTRAST
      ? [{ text, ratio, foreground, background }]
      : [];
  });
}
