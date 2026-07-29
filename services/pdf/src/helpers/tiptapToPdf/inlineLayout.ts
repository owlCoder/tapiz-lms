import type { jsPDF } from "jspdf";
import { C } from "../../core/colors";
import { FONT } from "../pdf";
import { fontStyleFor } from "./style";
import {
  CONTENT_BOTTOM,
  CONTENT_TOP,
  LINE_GAP,
  PT_TO_MM,
  type Align,
  type Cursor,
  type InlineRun,
  type Token,
} from "./types";

export function ensureSpace(cur: Cursor, needed: number): void {
  if (cur.y + needed > cur.pageH - CONTENT_BOTTOM) {
    cur.doc.addPage();
    cur.y = CONTENT_TOP;
  }
}

function tokenWidth(doc: jsPDF, t: Token, baseSize: number): number {
  const size = (t.run.fontSize ?? baseSize) * ((t.run.sub || t.run.sup) ? 0.75 : 1);
  doc.setFont(FONT, fontStyleFor(t.run));
  doc.setFontSize(size);
  return doc.getTextWidth(t.text);
}

export function renderInline(
  cur: Cursor,
  runs: InlineRun[],
  x: number,
  maxWidth: number,
  baseSize: number,
  align: Align = "left",
): void {
  const { doc } = cur;
  const tokens: Token[] = [];

  for (const run of runs) {
    if (run.text === "\n") {
      tokens.push({ text: "", run, hardBreak: true });
      continue;
    }
    const parts = run.text.split(/(\s+)/).filter((p) => p.length > 0);
    for (const p of parts) tokens.push({ text: p, run, hardBreak: false });
  }

  let lineTokens: Token[] = [];
  let lineWidth = 0;

  const flush = (isLastLine: boolean): void => {
    while (lineTokens.length && !lineTokens[lineTokens.length - 1].text.trim()) lineTokens.pop();
    const lineMaxSize = lineTokens.reduce((m, t) => Math.max(m, t.run.fontSize ?? baseSize), baseSize);
    const lineHeight = lineMaxSize * PT_TO_MM + LINE_GAP;
    ensureSpace(cur, lineHeight);

    const measured = lineTokens.reduce((sum, t) => sum + tokenWidth(doc, t, baseSize), 0);
    let cx = x;
    if (align === "center") cx = x + (maxWidth - measured) / 2;
    else if (align === "right") cx = x + (maxWidth - measured);

    const gaps = Math.max(0, lineTokens.filter((t) => t.text.trim()).length - 1);
    const slack = align === "justify" && !isLastLine && gaps > 0 ? (maxWidth - measured) / gaps : 0;

    for (const t of lineTokens) {
      const isSubSup = t.run.sub || t.run.sup;
      const size = (t.run.fontSize ?? baseSize) * (isSubSup ? 0.75 : 1);
      doc.setFont(FONT, fontStyleFor(t.run));
      doc.setFontSize(size);
      const w = doc.getTextWidth(t.text);
      const baselineShift = t.run.sub ? size * PT_TO_MM * 0.35 : t.run.sup ? -size * PT_TO_MM * 0.45 : 0;
      const ty = cur.y + baselineShift;

      if (t.run.highlight && t.text.trim()) {
        doc.setFillColor(...t.run.highlight);
        doc.rect(cx, cur.y - size * PT_TO_MM * 0.75, w, size * PT_TO_MM * 1.05, "F");
      }
      doc.setTextColor(...(t.run.color ?? C.gray900));
      doc.text(t.text, cx, ty);
      if (t.run.underline && t.text.trim()) {
        doc.setDrawColor(...(t.run.color ?? C.gray900));
        doc.setLineWidth(0.3);
        doc.line(cx, ty + 0.8, cx + w, ty + 0.8);
      }
      // Clickable region over the glyphs. Added per token rather than per run because a run that
      // wraps is drawn as several tokens on different lines, each needing its own annotation.
      if (t.run.href && t.text.trim()) {
        doc.link(cx, ty - size * PT_TO_MM * 0.75, w, size * PT_TO_MM * 1.05, { url: t.run.href });
      }
      cx += w + (t.text.trim() ? slack : 0);
    }

    cur.y += lineHeight;
    lineTokens = [];
    lineWidth = 0;
  };

  for (const t of tokens) {
    if (t.hardBreak) {
      flush(true);
      continue;
    }
    const w = tokenWidth(doc, t, baseSize);
    if (lineWidth + w > maxWidth && lineTokens.length > 0) flush(false);
    lineTokens.push(t);
    lineWidth += w;
  }

  if (lineTokens.length > 0) flush(true);
}
