import type { TiptapDoc, TiptapNode, TiptapMark } from "../../../Domain/dto/documents/TiptapContent";

/** Node/mark whitelist for document content. Anything outside is stripped. */
const ALLOWED_NODES = new Set([
  "doc", "heading", "paragraph", "bulletList", "orderedList", "listItem",
  "blockquote", "horizontalRule", "table", "tableRow", "tableHeader", "tableCell",
  "text", "hardBreak",
]);
const ALLOWED_MARKS = new Set([
  "bold", "italic", "underline", "textStyle", "highlight", "subscript", "superscript",
]);

const ALIGN_VALUES = new Set(["left", "center", "right", "justify"]);
const MAX_INDENT = 8;
const FONT_SIZE_MIN = 8;
const FONT_SIZE_MAX = 128;
/**
 * Font families offered by the editors. Restricting the set keeps PDF rendering
 * predictable, and anything outside it is dropped on save.
 *
 * MUST stay in sync with `DECK_FONT_IDS` in
 * `apps/web/src/features/slides/templates/deckFonts.ts` (the API cannot import
 * from the web app, so this is a deliberate mirror). A family missing here is
 * silently stripped: the user picks it, sees it applied, and loses it on
 * reload. `"DejaVu Sans"` is kept beyond that list so decks and documents
 * written before the catalogue existed keep their stored formatting.
 */
const ALLOWED_FONT_FAMILIES = new Set([
  "Inter Variable",
  "Arial",
  "Verdana",
  "Tahoma",
  "Trebuchet MS",
  "Georgia",
  "Times New Roman",
  "Palatino Linotype",
  "Courier New",
  "Consolas",
  "Impact",
  // Legacy value, no longer offered in the picker but still present in old content.
  "DejaVu Sans",
]);

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Accepts only `#rgb`/`#rrggbb`; anything else (CSS functions, urls, named colors) is rejected. */
function safeColor(value: unknown): string | undefined {
  return typeof value === "string" && HEX_COLOR.test(value.trim()) ? value.trim() : undefined;
}

/** Parses a CSS font-size like "12px"/"12pt"/"12" and clamps to the allowed range. */
export interface TiptapSanitizeOptions {
  /** Documents default to 128px; fixed-canvas consumers such as Decks may override this. */
  fontSizeMax?: number;
}

function safeFontSize(value: unknown, max = FONT_SIZE_MAX): string | undefined {
  if (typeof value !== "string") return undefined;
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return undefined;
  const clamped = Math.min(max, Math.max(FONT_SIZE_MIN, Math.round(n)));
  return `${clamped}px`;
}

function safeFontFamily(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/["']/g, "").trim();
  return ALLOWED_FONT_FAMILIES.has(cleaned) ? cleaned : undefined;
}

/** Keeps only the recognized attrs of a mark, each validated; drops the mark if nothing survives. */
function sanitizeMarkAttrs(mark: TiptapMark, options: TiptapSanitizeOptions): TiptapMark | null {
  if (mark.type === "textStyle") {
    const attrs: Record<string, unknown> = {};
    const color = safeColor(mark.attrs?.color);
    const fontSize = safeFontSize(mark.attrs?.fontSize, options.fontSizeMax ?? FONT_SIZE_MAX);
    const fontFamily = safeFontFamily(mark.attrs?.fontFamily);
    if (color) attrs.color = color;
    if (fontSize) attrs.fontSize = fontSize;
    if (fontFamily) attrs.fontFamily = fontFamily;
    // A textStyle mark with no usable attrs carries no meaning — drop it.
    return Object.keys(attrs).length ? { type: "textStyle", attrs } : null;
  }
  if (mark.type === "highlight") {
    const color = safeColor(mark.attrs?.color);
    return { type: "highlight", ...(color ? { attrs: { color } } : {}) };
  }
  // bold / italic / underline / subscript / superscript carry no attrs.
  return { type: mark.type };
}

function sanitizeMarks(
  marks: TiptapMark[] | undefined,
  options: TiptapSanitizeOptions,
): TiptapMark[] | undefined {
  if (!Array.isArray(marks)) return undefined;
  const kept = marks
    .filter((m): m is TiptapMark => !!m && typeof m.type === "string" && ALLOWED_MARKS.has(m.type))
    .map((mark) => sanitizeMarkAttrs(mark, options))
    .filter((m): m is TiptapMark => m !== null);
  return kept.length ? kept : undefined;
}

/** Keeps only the structural attrs we map to PDF. `level`, `textAlign`, and `indent` per node. */
function sanitizeNodeAttrs(node: TiptapNode): Record<string, unknown> | undefined {
  const src = node.attrs;
  if (!src || typeof src !== "object") return undefined;
  const out: Record<string, unknown> = {};

  if (node.type === "heading") {
    const level = Number(src.level);
    out.level = Number.isFinite(level) ? Math.min(3, Math.max(1, Math.round(level))) : 1;
  }
  if (node.type === "heading" || node.type === "paragraph") {
    if (typeof src.textAlign === "string" && ALIGN_VALUES.has(src.textAlign)) {
      out.textAlign = src.textAlign;
    }
    const indent = Number(src.indent);
    if (Number.isFinite(indent) && indent > 0) {
      out.indent = Math.min(MAX_INDENT, Math.round(indent));
    }
  }
  // Other node attrs (table colwidth, etc.) are not part of the PDF mapping and are intentionally dropped.
  return Object.keys(out).length ? out : undefined;
}

function sanitizeNode(node: TiptapNode, options: TiptapSanitizeOptions): TiptapNode | null {
  if (!node || typeof node.type !== "string" || !ALLOWED_NODES.has(node.type)) return null;
  const out: TiptapNode = { type: node.type };
  const attrs = sanitizeNodeAttrs(node);
  if (attrs) out.attrs = attrs;
  if (typeof node.text === "string") out.text = node.text;
  const marks = sanitizeMarks(node.marks, options);
  if (marks) out.marks = marks;
  if (Array.isArray(node.content)) {
    const children = node.content
      .map((child) => sanitizeNode(child, options))
      .filter((n): n is TiptapNode => n !== null);
    if (children.length) out.content = children;
  }
  return out;
}

/** Whitelist a Tiptap document to the allowed node/mark scope. `image` and any unknown node never survives. */
export function sanitizeTiptapDoc(
  input: unknown,
  options: TiptapSanitizeOptions = {},
): TiptapDoc {
  const root = input as TiptapNode | undefined;
  if (!root || root.type !== "doc") return { type: "doc", content: [] };
  const content = Array.isArray(root.content)
    ? root.content
      .map((node) => sanitizeNode(node, options))
      .filter((n): n is TiptapNode => n !== null)
    : [];
  return { type: "doc", content };
}
