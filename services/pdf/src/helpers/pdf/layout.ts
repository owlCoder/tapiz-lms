import { jsPDF } from "jspdf";
import { BRAND } from "../../core/brand";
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

// Tapiz LMS mark on a 48-unit grid: an ink tile with six slanted pills (an open book), one lime.
// jsPDF has no SVG support, so this is a 1:1 translation of the logo's paths.
const LOGO_PILLS: ReadonlyArray<{ from: [number, number]; to: [number, number]; fill: RGB }> = [
  { from: [12, 13], to: [21, 16], fill: C.white! },
  { from: [12, 22], to: [21, 25], fill: C.white! },
  { from: [12, 31], to: [21, 34], fill: C.white! },
  { from: [36, 13], to: [27, 16], fill: C.white! },
  { from: [36, 22], to: [27, 25], fill: C.lime! },
  { from: [36, 31], to: [27, 34], fill: C.white! },
];

/** Draws the mark `size` mm wide, top-left at (x, y). */
function drawLmsMark(doc: jsPDF, x: number, y: number, size: number): void {
  const scale = size / 48;
  doc.setFillColor(...C.gray900!);
  doc.roundedRect(x, y, size, size, 12 * scale, 12 * scale, "F");

  doc.setLineCap("round");
  doc.setLineWidth(5.6 * scale);
  for (const { from, to, fill } of LOGO_PILLS) {
    doc.setDrawColor(...fill);
    doc.line(x + from[0] * scale, y + from[1] * scale, x + to[0] * scale, y + to[1] * scale);
  }
  doc.setLineCap("butt");
}

export function drawHeaderBrand(doc: jsPDF, rightX: number, centerY: number): void {
  const word = "Tapiz";
  const chip = "LMS";
  const logoSz = 7;
  const gap = 2.2;
  const chipPad = 1.8;

  doc.setFont(FONT, "bold");
  doc.setFontSize(12);
  const wordW = doc.getTextWidth(word);
  doc.setFontSize(6.5);
  const chipW = doc.getTextWidth(chip) + chipPad * 2;
  const totalW = logoSz + gap + wordW + gap + chipW;
  const startX = rightX - totalW;

  drawLmsMark(doc, startX, centerY - logoSz / 2, logoSz);

  const wx = startX + logoSz + gap;
  doc.setFont(FONT, "bold");
  doc.setFontSize(12);
  doc.setTextColor(...C.gray900!);
  doc.text(word, wx, centerY, { baseline: "middle" });

  const cx = wx + wordW + gap;
  doc.setFillColor(...C.lime!);
  doc.roundedRect(cx, centerY - 2.4, chipW, 4.8, 0.8, 0.8, "F");
  doc.setFontSize(6.5);
  doc.setTextColor(...C.gray900!);
  doc.text(chip, cx + chipW / 2, centerY, { align: "center", baseline: "middle" });
}

/**
 * Footer on every page. `lead` is the product name, or the seller on an invoice. Also records the
 * product in the document properties.
 */
export function drawFooter(doc: jsPDF, lead: string = BRAND.product): void {
  const totalPages = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  const pageH = doc.internal.pageSize.getHeight();
  const pageW = doc.internal.pageSize.getWidth();
  const poweredBy = lead.includes(BRAND.company) ? null : BRAND.poweredBy;
  const footerText = [lead, poweredBy, BRAND.websiteLabel, formatDateTime(new Date().toISOString())]
    .filter(Boolean)
    .join(" · ");

  doc.setProperties({ creator: `${BRAND.product}. ${BRAND.poweredBy}` });

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...C.gray200!);
    doc.setLineWidth(0.3);
    doc.line(9, pageH - 12, pageW - 9, pageH - 12);
    doc.setFontSize(6.5);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray500!);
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
