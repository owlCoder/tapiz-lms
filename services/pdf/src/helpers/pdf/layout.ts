import { jsPDF } from "jspdf";
import { C, type RGB } from "../../core/colors";
import { formatDateTime } from "../text";
import { FONT } from "./fonts";
import { fillRect, strokeRect } from "./primitives";

export interface KpiCard {
  label: string;
  value: string;
  color: RGB;
  sub?: string;
}

export interface SessionBar {
  sessionNumber: string;
  count: string;
}

export function drawPageHeader(
  doc: jsPDF,
  pageW: number,
  title: string,
  subtitle: string,
): void {
  const headerH = 22;

  fillRect(doc, 0, 0, pageW, headerH, C.white);
  fillRect(doc, 0, 0, 3, headerH, C.primary);

  doc.setDrawColor(...C.gray200);
  doc.setLineWidth(0.3);
  doc.line(0, headerH, pageW, headerH);

  doc.setTextColor(...C.gray900);
  doc.setFontSize(13);
  doc.setFont(FONT, "bold");
  doc.text(title, 9, 10);

  doc.setFontSize(7.5);
  doc.setFont(FONT, "normal");
  doc.setTextColor(...C.gray500);
  doc.text(subtitle, 9, 17);

  drawHeaderBrand(doc, pageW - 9, headerH / 2);
}

// LMS "Niti" (threads) mark — bar `M18 8 V34 H36` / accent `M30 14 L40 24` on a 48-unit grid,
// per _local/reference/logo-icon-system.md. Ink `#221c30`; LMS's accent doesn't cross the bar so
// no halo stroke is needed (unlike multi-segment glyphs). Drawn as raw strokes here (not an SVG
// import) since jsPDF has no SVG path support — do not redraw/re-derive the geometry, this is a
// 1:1 scale-and-translate of the same path data `EcosystemLogoMark.tsx` (apps/web) renders.
const LOGO_INK: [number, number, number] = [0x22, 0x1c, 0x30];
const LOGO_ACCENT: [number, number, number] = [0x5b, 0x74, 0xe8];

/** Draws the LMS glyph (mono ink, no tile) at design size `48 * scale` mm, top-left at (x, y). */
function drawLmsGlyph(doc: jsPDF, x: number, y: number, scale: number): void {
  const p = (vx: number, vy: number): [number, number] => [x + vx * scale, y + vy * scale];

  doc.setLineCap("round");
  doc.setLineJoin("round");

  // Ink bar: "L" shape, two segments (M18 8 V34 H36).
  doc.setDrawColor(...LOGO_INK);
  doc.setLineWidth(9 * scale);
  doc.line(...p(18, 8), ...p(18, 34));
  doc.line(...p(18, 34), ...p(36, 34));

  // Accent thread: diagonal flick (M30 14 L40 24) — doesn't cross the bar, no halo needed.
  doc.setDrawColor(...LOGO_ACCENT);
  doc.setLineWidth(9 * scale);
  doc.line(...p(30, 14), ...p(40, 24));
}

export function drawHeaderBrand(doc: jsPDF, rightX: number, centerY: number, chip = "LMS"): void {
  const word = "Tapiz";
  const logoSz = 6;
  const gap = 2.2;
  const chipPad = 1.8;

  doc.setFont(FONT, "bold");
  doc.setFontSize(12);
  const wordW = doc.getTextWidth(word);
  doc.setFontSize(6.5);
  const chipW = doc.getTextWidth(chip) + chipPad * 2;
  const totalW = logoSz + gap + wordW + gap + chipW;
  const startX = rightX - totalW;

  const ly = centerY - logoSz / 2;
  drawLmsGlyph(doc, startX, ly, logoSz / 48);

  const wx = startX + logoSz + gap;
  doc.setFont(FONT, "bold");
  doc.setFontSize(12);
  doc.setTextColor(...C.gray900);
  doc.text(word, wx, centerY, { baseline: "middle" });

  const cx = wx + wordW + gap;
  doc.setFillColor(...C.primary50);
  doc.setDrawColor(...C.primary300);
  doc.setLineWidth(0.3);
  doc.roundedRect(cx, centerY - 2.4, chipW, 4.8, 0.8, 0.8, "FD");
  doc.setFont(FONT, "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(...C.primary);
  doc.text(chip, cx + chipW / 2, centerY, { align: "center", baseline: "middle" });
}

export function drawFooter(doc: jsPDF, brand: string): void {
  const totalPages = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  const pageH = doc.internal.pageSize.getHeight();
  const pageW = doc.internal.pageSize.getWidth();
  const footerText = `${brand} · ${formatDateTime(new Date().toISOString())}`;

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...C.gray200);
    doc.setLineWidth(0.3);
    doc.line(9, pageH - 12, pageW - 9, pageH - 12);
    doc.setFontSize(6.5);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray400);
    doc.text(footerText, 9, pageH - 7);
    doc.text(`${i} / ${totalPages}`, pageW - 9, pageH - 7, { align: "right" });
  }
}

export function kpiCards(
  doc: jsPDF,
  pageW: number,
  y: number,
  cards: KpiCard[],
): number {
  const margin = 9, gap = 3;
  const n = cards.length;
  const cardW = (pageW - margin * 2 - gap * (n - 1)) / n;
  const cardH = 22;

  cards.forEach((card, i) => {
    const cx = margin + i * (cardW + gap);

    fillRect(doc, cx, y, cardW, cardH, C.white);
    strokeRect(doc, cx, y, cardW, cardH, C.gray200);
    fillRect(doc, cx, y, cardW, 2, card.color);

    doc.setFontSize(15);
    doc.setFont(FONT, "bold");
    doc.setTextColor(...card.color);
    doc.text(card.value, cx + cardW / 2, y + 12, { align: "center" });

    doc.setFontSize(6.5);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray500);
    doc.text(card.label, cx + cardW / 2, y + 18, { align: "center" });

    if (card.sub) {
      doc.setFontSize(5);
      doc.setTextColor(...C.gray400);
      doc.text(card.sub, cx + cardW / 2, y + 21, { align: "center" });
    }
  });

  return y + cardH + 6;
}

export function progressBar(
  doc: jsPDF,
  x: number, y: number, w: number,
  pct: number, required: number,
): void {
  const barH = 5;
  fillRect(doc, x, y, w, barH, C.gray100);

  const fillW = Math.max(2, (w * Math.min(pct, 100)) / 100);
  const fillColor: RGB =
    pct >= required ? C.emerald : pct >= 50 ? C.amber : C.red;
  fillRect(doc, x, y, fillW, barH, fillColor);

  const markerX = x + (w * required) / 100;
  doc.setDrawColor(...C.amber);
  doc.setLineWidth(0.5);
  doc.line(markerX, y - 1.5, markerX, y + barH + 1.5);

  doc.setFontSize(6);
  doc.setFont(FONT, "normal");
  doc.setTextColor(...C.gray400);
  doc.text("0%", x, y + barH + 3.5);
  doc.setTextColor(...C.amber);
  doc.text(`${required}% (prag)`, markerX, y + barH + 3.5, { align: "center" });
  doc.setTextColor(...C.gray400);
  doc.text("100%", x + w, y + barH + 3.5, { align: "right" });

  if (fillW > 20 && pct > 15) {
    doc.setFontSize(5);
    doc.setTextColor(...C.white);
    doc.text(`${Math.round(pct)}%`, x + fillW - 3, y + barH - 1.5, { align: "right" });
  }
}

export function sessionBars(
  doc: jsPDF,
  pageW: number,
  y: number,
  sessions: SessionBar[],
  total: number,
): number {
  const margin = 16;
  const chartW = pageW - margin * 2;
  const maxH = 26;
  const n = sessions.length;
  if (n === 0) return y;

  const barW = Math.min(11, (chartW - (n - 1) * 2) / n);
  const totalBarsW = n * barW + (n - 1) * 2;
  const startX = margin + (chartW - totalBarsW) / 2;

  doc.setDrawColor(...C.gray200);
  doc.setLineWidth(0.3);
  doc.line(margin, y + maxH, margin + chartW, y + maxH);

  sessions.forEach((s, i) => {
    const p = total > 0 ? parseInt(s.count) / total : 0;
    const barH = Math.max(2, p * maxH);
    const bx = startX + i * (barW + 2);
    const by = y + maxH - barH;
    const color: RGB = p >= 0.7 ? C.emerald : p >= 0.5 ? C.amber : C.primary;
    fillRect(doc, bx, by, barW, barH, color);

    doc.setFontSize(5.5);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray500);
    doc.text(`T${s.sessionNumber}`, bx + barW / 2, y + maxH + 4, { align: "center" });

    if (barH > 10) {
      doc.setFontSize(4.5);
      doc.setTextColor(...C.white);
      doc.text(`${Math.round(p * 100)}%`, bx + barW / 2, by + barH - 2, { align: "center" });
    }
  });

  return y + maxH + 10;
}

export function sectionTitle(doc: jsPDF, y: number, text: string): void {
  fillRect(doc, 9, y - 2, 3, 6, C.primary);
  doc.setFontSize(9.5);
  doc.setFont(FONT, "bold");
  doc.setTextColor(...C.gray800);
  doc.text(text, 15, y + 2);
}
