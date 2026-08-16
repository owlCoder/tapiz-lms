import type { TiptapDoc, TiptapNode, TiptapMark } from "../../../Domain/dto/documents/TiptapContent";

/** Node/mark whitelist for document content. Anything outside is stripped. */
const ALLOWED_NODES = new Set([
  "doc", "heading", "paragraph", "bulletList", "orderedList", "listItem",
  "blockquote", "horizontalRule", "pageBreak", "table", "tableRow", "tableHeader", "tableCell",
  "text", "hardBreak", "image",
]);

const ALLOWED_MARKS = new Set([
  "bold", "italic", "underline", "textStyle", "highlight", "subscript", "superscript", "link",
]);

/**
 * Schemes a link mark may use. `javascript:` and `data:` are the ones that matter: a stored
 * `javascript:` href is script execution in every reader's session, and `data:text/html` is the
 * same thing wearing a hat. Allowing only this list (rather than blocking known-bad ones) means a
 * scheme nobody thought of — `vbscript:`, `blob:`, a future one — is rejected by default.
 */
const ALLOWED_LINK_SCHEMES = new Set(["http:", "https:", "mailto:"]);
const MAX_HREF_LENGTH = 2048;

/**
 * Validates a link href, returning the normalized absolute URL or `undefined`.
 *
 * Parsing with `URL` rather than a regex is deliberate: it resolves the scheme the same way the
 * browser will, so a payload that hides its scheme behind leading control characters or mixed case
 * (`java\tscript:`, `JaVaScRiPt:`) cannot pass here and then execute in the client. Protocol-relative
 * and relative hrefs have no base to resolve against in a stored document, so they are rejected too.
 */
function safeHref(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_HREF_LENGTH) return undefined;
  try {
    const url = new URL(trimmed);
    return ALLOWED_LINK_SCHEMES.has(url.protocol) ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * An image node may carry ONLY a storage file id — never a `src`.
 *
 * This is what keeps base64 blobs and remote URLs out of `documents.content`: a `data:` URL would
 * bloat the jsonb (and multiply the TOAST churn measured on `decks`), while an external `src` would
 * leak the reader's IP to a third-party host and break PDF export. The client resolves the id to a
 * short-lived signed URL at render time instead.
 */
function safeFileId(value: unknown): string | undefined {
  return typeof value === "string" && UUID_RE.test(value.trim()) ? value.trim() : undefined;
}

/** 0 < width ≤ 100, as a percentage of the text column. Anything else falls back to full width. */
function safeImageWidth(value: unknown): number | undefined {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return Math.min(100, Math.round(n));
}

/**
 * Ceiling for a floating image's `flowY`/`x`, in px. Generous on purpose: these are the editor's
 * own CSS-pixel coordinate space (`.tapiz-doc-flow`'s `offsetTop`), which can legitimately run into
 * the tens of thousands for a very long multi-page document — the bound here exists only to reject
 * abusive/malformed payloads, not to constrain a real document's layout.
 */
const MAX_FLOATING_OFFSET_PX = 100_000;

/** 0 <= value <= MAX_FLOATING_OFFSET_PX. Used for both `flowY` and `x`. */
function safeFloatingOffset(value: unknown): number | undefined {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > MAX_FLOATING_OFFSET_PX) return undefined;
  return Math.round(n);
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
  if (mark.type === "link") {
    // No href, no link: the mark is dropped and the text it wrapped survives unlinked.
    const href = safeHref(mark.attrs?.href);
    if (!href) return null;
    // `target`/`rel` are not stored — the renderer decides those, so a saved document cannot
    // dictate how a future client opens it.
    return { type: "link", attrs: { href } };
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
  if (node.type === "image") {
    // `src` is deliberately NOT copied — see safeFileId. Only these attrs survive.
    const fileId = safeFileId(src.fileId);
    if (fileId) out.fileId = fileId;
    const width = safeImageWidth(src.width);
    if (width !== undefined) out.width = width;
    if (typeof src.alt === "string" && src.alt.trim()) out.alt = src.alt.trim().slice(0, 300);
    // Floating position (see `imageExtension.ts` on the client for the coordinate-space rationale:
    // `flowY` is an absolute offset from the top of the document flow, not a page index). `floating`
    // only survives as `true` alongside a valid `flowY`/`x` pair — a malformed pair falls back to
    // inline rather than floating with an undefined position.
    if (src.floating === true) {
      const flowY = safeFloatingOffset(src.flowY);
      const x = safeFloatingOffset(src.x);
      if (flowY !== undefined && x !== undefined) {
        out.floating = true;
        out.flowY = flowY;
        out.x = x;
      }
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
  // An image with no usable file id cannot render, so it is dropped rather than stored broken.
  // This is also the check that discards a node whose only `src` was a data: URL or remote link.
  if (node.type === "image" && !attrs?.fileId) return null;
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

/**
 * Whitelist a Tiptap document to the allowed node/mark scope. Any unknown node is stripped; an
 * `image` node survives only when it carries a valid storage `fileId` (never a `src`).
 */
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
