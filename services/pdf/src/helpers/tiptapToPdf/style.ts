import { C, type RGB } from "../../core/colors";
import {
  INDENT_STEP,
  PX_TO_PT,
  type Align,
  type InheritedStyle,
  type InlineRun,
  type TiptapNode,
} from "./types";

const HEX = /^#(?:([0-9a-fA-F]{3})|([0-9a-fA-F]{6}))$/;

export function hexToRgb(value: unknown): RGB | undefined {
  if (typeof value !== "string") return undefined;
  const m = HEX.exec(value.trim());
  if (!m) return undefined;
  const hex = m[1] ? m[1].split("").map((c) => c + c).join("") : m[2];
  const n = parseInt(hex, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function parseFontSizePt(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return undefined;
  return value.includes("pt") ? n : n * PX_TO_PT;
}

export function readAlign(node: TiptapNode): Align {
  const a = node.attrs?.textAlign;
  return a === "center" || a === "right" || a === "justify" ? a : "left";
}

export function readIndent(node: TiptapNode): number {
  const n = Number(node.attrs?.indent);
  return Number.isFinite(n) && n > 0 ? n * INDENT_STEP : 0;
}

export function fontStyleFor(run: InlineRun): "normal" | "bold" | "italic" {
  if (run.bold) return "bold";
  if (run.italic) return "italic";
  return "normal";
}

export function collectRuns(node: TiptapNode, inherited: InheritedStyle): InlineRun[] {
  const runs: InlineRun[] = [];
  const walk = (n: TiptapNode, style: InheritedStyle): void => {
    if (n.type === "text" && typeof n.text === "string") {
      const marks = n.marks ?? [];
      const types = new Set(marks.map((m) => m.type));
      const textStyle = marks.find((m) => m.type === "textStyle");
      const highlightMark = marks.find((m) => m.type === "highlight");
      const linkMark = marks.find((m) => m.type === "link");
      const href = typeof linkMark?.attrs?.href === "string" ? linkMark.attrs.href : undefined;
      runs.push({
        text: n.text,
        bold: style.bold || types.has("bold"),
        italic: style.italic || types.has("italic"),
        // A link reads as a link on paper too, where the annotation is invisible.
        underline: style.underline || types.has("underline") || href !== undefined,
        // An explicit text colour still wins, so deliberately styled links keep their colour.
        color: hexToRgb(textStyle?.attrs?.color) ?? (href !== undefined ? C.primary300 : style.color),
        href,
        highlight: highlightMark ? (hexToRgb(highlightMark.attrs?.color) ?? C.amber50) : undefined,
        fontSize: parseFontSizePt(textStyle?.attrs?.fontSize) ?? style.fontSize,
        sub: types.has("subscript"),
        sup: types.has("superscript"),
      });
    } else if (n.type === "hardBreak") {
      runs.push({
        text: "\n",
        bold: style.bold,
        italic: style.italic,
        underline: style.underline,
        color: style.color,
        fontSize: style.fontSize,
      });
    } else if (Array.isArray(n.content)) {
      for (const child of n.content) walk(child, style);
    }
  };
  walk(node, inherited);
  return runs;
}

export function cellText(cell: TiptapNode): string {
  const runs = collectRuns(cell, { bold: false, italic: false, underline: false });
  return runs.map((r) => (r.text === "\n" ? " " : r.text)).join("");
}
