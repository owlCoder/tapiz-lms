import { jsPDF } from "jspdf";
import { C, type RGB } from "../core/colors";
import { FONT, drawPageHeader, fillRect, strokeRect } from "../helpers/pdf";
import type { ScoresheetBody } from "../schemas/scoresheet.schema";
import type { ColStats } from "../services/scoresheet.service";

type Col = ScoresheetBody["columns"][number];

const COMPONENT_COLORS: RGB[] = [
  C.emerald, C.blue, C.primary, C.amber, C.primary700, C.primary300, C.gray600,
];

export function componentColor(colIndex: number): RGB {
  return COMPONENT_COLORS[colIndex % COMPONENT_COLORS.length]!;
}

export function formatCellValue(val: unknown): string {
  if (val === undefined || val === null || val === "") return "";
  const n = parseFloat(String(val));
  if (isNaN(n)) return String(val);
  return String(Math.round(n * 100) / 100);
}

function drawStatsCard(
  doc: jsPDF,
  x: number,
  y: number,
  cardW: number,
  col: Col,
  stats: ColStats,
): number {
  const maxP = col.maxPoints ? ` (max ${col.maxPoints})` : "";
  const title = `${col.name}${maxP}`;
  const statRows: [string, string][] = [
    ["Broj studenata sa poenima:", String(stats.count)],
    ["Ukupno poena:", stats.sum !== null ? stats.sum.toFixed(2) : "-"],
    ["Prosek poena:", stats.average !== null ? stats.average.toFixed(2) : "-"],
    ["Medijana:", stats.median !== null ? stats.median.toFixed(2) : "-"],
    ["Standardna devijacija:", stats.stdDev !== null ? stats.stdDev.toFixed(2) : "-"],
    ["Min / Max:", stats.min !== null && stats.max !== null ? `${stats.min.toFixed(2)} / ${stats.max.toFixed(2)}` : "-"],
  ];
  if (col.maxPoints && stats.average !== null) {
    statRows.push(["Procentualni prosek:", `${((stats.average / col.maxPoints) * 100).toFixed(2)}%`]);
  }

  const lineH = 4;
  const headerH = 10;
  const cardH = headerH + statRows.length * lineH + 5;

  doc.setFillColor(...C.white);
  doc.rect(x, y, cardW, cardH, "F");
  doc.setDrawColor(...C.gray200);
  doc.setLineWidth(0.3);
  doc.rect(x, y, cardW, cardH, "S");
  doc.setFillColor(...C.primary);
  doc.rect(x, y, cardW, 2, "F");

  doc.setFontSize(8.5);
  doc.setFont(FONT, "bold");
  doc.setTextColor(...C.primary800);
  doc.text(title, x + 4, y + 7);

  doc.setFontSize(7);
  let textY = y + 13;
  for (const [label, value] of statRows) {
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray600);
    doc.text(label, x + 4, textY);
    doc.setFont(FONT, "bold");
    doc.setTextColor(...C.gray900);
    doc.text(value, x + cardW - 4, textY, { align: "right" });
    textY += lineH;
  }

  return cardH;
}

export function drawStatsSummary(
  doc: jsPDF,
  pageW: number,
  y: number,
  studentCount: number,
  cols: Col[],
  statistics: Record<string, ColStats>,
): number {
  const margin = 9;
  const panelW = pageW - margin * 2;
  const legendW = cols.length > 0 ? Math.min(82, panelW * 0.3) : 0;
  const statsW = panelW - legendW;
  const panelH = 26;

  fillRect(doc, margin, y, panelW, panelH, C.white);
  strokeRect(doc, margin, y, panelW, panelH, C.gray200);

  doc.setFontSize(8);
  doc.setFont(FONT, "bold");
  doc.setTextColor(...C.gray700);
  doc.text("STATISTIKA", margin + 4, y + 5.5);

  const barCols = cols.slice(0, 6);
  const cells: { label: string; value: string; sub?: string; color: RGB }[] = [
    { label: "Broj studenata", value: String(studentCount), color: C.primary },
  ];
  for (let i = 0; i < barCols.length; i++) {
    const col = barCols[i]!;
    const s = statistics[String(col.id)];
    cells.push({
      label: `Prosek (${col.name})`,
      value: s?.average != null ? s.average.toFixed(2) : "-",
      sub: col.maxPoints ? `/ ${col.maxPoints}` : undefined,
      color: componentColor(i),
    });
  }

  const cellGap = 2;
  const cellW = (statsW - 6 - cellGap * (cells.length - 1)) / cells.length;
  const cellsX = margin + 4;
  const labelY = y + 12;
  const valueY = y + 21;
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]!;
    const cx = cellsX + i * (cellW + cellGap);
    doc.setFontSize(5.8);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray500);
    doc.text(cell.label, cx, labelY, { maxWidth: cellW });
    doc.setFontSize(12);
    doc.setFont(FONT, "bold");
    doc.setTextColor(...cell.color);
    doc.text(cell.value, cx, valueY);
    if (cell.sub) {
      const vW = doc.getTextWidth(cell.value);
      doc.setFontSize(6);
      doc.setFont(FONT, "normal");
      doc.setTextColor(...C.gray400);
      doc.text(cell.sub, cx + vW + 1.5, valueY);
    }
  }

  if (legendW > 0) {
    const divX = margin + statsW;
    doc.setDrawColor(...C.gray200);
    doc.setLineWidth(0.3);
    doc.line(divX, y + 3, divX, y + panelH - 3);

    const legendCols = cols.slice(0, 8);
    const colCount = legendCols.length > 4 ? 2 : 1;
    const perCol = Math.ceil(legendCols.length / colCount);
    const subW = (legendW - 6) / colCount;
    for (let i = 0; i < legendCols.length; i++) {
      const col = legendCols[i]!;
      const c = Math.floor(i / perCol);
      const r = i % perCol;
      const lx = divX + 4 + c * subW;
      const ly = y + 7 + r * 4.6;
      doc.setFillColor(...componentColor(i));
      doc.circle(lx + 0.9, ly - 0.9, 0.9, "F");
      doc.setFontSize(6);
      doc.setFont(FONT, "normal");
      doc.setTextColor(...C.gray600);
      doc.text(col.name, lx + 3.2, ly, { maxWidth: subW - 4 });
    }
  }

  return y + panelH + 4;
}

/** Signature line for the print-friendly (physical archive) export — placed below the table on the last page. */
export function drawSignatureBlock(doc: jsPDF, pageW: number): void {
  const pageH = doc.internal.pageSize.getHeight();
  const lineY = pageH - 24;
  const lineW = 60;
  const marginRight = 10;
  const x2 = pageW - marginRight;
  const x1 = x2 - lineW;

  doc.setDrawColor(...C.gray400);
  doc.setLineWidth(0.3);
  doc.line(x1, lineY, x2, lineY);

  doc.setFontSize(7);
  doc.setFont(FONT, "normal");
  doc.setTextColor(...C.gray600);
  doc.text("Potpis", x1, lineY + 4);
}

export function drawStatisticsPages(
  doc: jsPDF,
  pageW: number,
  title: string,
  statsCols: Col[],
  statistics: Record<string, ColStats>,
): void {
  doc.addPage();
  drawPageHeader(doc, pageW, `Statistike — ${title}`, "Detaljni proračuni po aktivnostima");

  const cardGap = 4;
  const cardMargin = 12;
  const cardW = (pageW - 2 * cardMargin - 2 * cardGap) / 3;
  const pageH = doc.internal.pageSize.getHeight();
  let currentY = 32;

  for (let i = 0; i < statsCols.length; i += 3) {
    const rowCols = statsCols.slice(i, i + 3);
    const rowH = Math.max(
      ...rowCols.map((col) => {
        const s = statistics[String(col.id)];
        const rows = 7 + (col.maxPoints && s?.average !== null ? 1 : 0);
        return 10 + rows * 4 + 5;
      }),
      0,
    );
    if (currentY + rowH + cardGap > pageH - 20) {
      doc.addPage();
      drawPageHeader(doc, pageW, `Statistike — ${title} (nastavak)`, "");
      currentY = 32;
    }
    for (let j = 0; j < rowCols.length; j++) {
      const col = rowCols[j]!;
      const stats = statistics[String(col.id)];
      if (!stats) continue;
      drawStatsCard(doc, cardMargin + j * (cardW + cardGap), currentY, cardW, col, stats);
    }
    currentY += rowH + cardGap;
  }
}
