import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C } from "../core/colors";
import {
  drawPageHeader, drawFooter, fillRect,
  tableBodyStyles, tableAltRowStyles,
  registerFonts, FONT,
} from "../helpers/pdf";
import type { ScoresheetBody } from "../schemas/scoresheet.schema";
import type { ColStats } from "../services/scoresheet.service";
type Col = ScoresheetBody["columns"][number];
type Row = ScoresheetBody["rows"][number];
import { componentColor, drawSignatureBlock, drawStatisticsPages, drawStatsSummary, formatCellValue } from "./scoresheetHelpers";

export function generateScoresheetPdf(
  body: ScoresheetBody,
  visibleCols: Col[],
  statistics: Record<string, ColStats>,
): Uint8Array {
  const { name, academicYear, rows } = body;
  // Header title is user-chosen; defaults to the sheet name when not provided.
  const title = body.title?.trim() || name;
  const printFriendly = body.printFriendly === true;
  const statsCols = visibleCols.slice(0, 9);

  const doc   = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  drawPageHeader(
    doc, pageW,
    title,
    `Akademska ${academicYear ?? ""}`,
  );

  // ── Summary statistics bar (page 1) — skipped in print-friendly mode, which
  // is meant for physical archive/signature, not on-screen analysis.
  const tableStartY = printFriendly
    ? 28
    : drawStatsSummary(doc, pageW, 26, rows.length, statsCols, statistics);

  // ── Main data table ────────────────────────────────────────────────
  // Min/Max/Prosek are already shown in the STATISTIKA bar above, so the table
  // starts straight with student rows (no summary rows).
  const head   = [["#", "Student", "Indeks", ...visibleCols.map((col) => col.name)]];

  const dataRows = rows.map((row: Row, idx: number) => [
    String(idx + 1),
    row.studentName ?? "",
    row.indexNumber ?? "",
    ...visibleCols.map((col) => formatCellValue(row.computedCells?.[String(col.id)])),
  ]);

  const marginLeft = 10, marginRight = 10;
  const availW     = pageW - marginLeft - marginRight;
  const col0w = 10, col1w = 44, col2w = 28;
  const dynW  = visibleCols.length > 0 ? Math.max(18, (availW - col0w - col1w - col2w) / visibleCols.length) : 0;

  const colStyles: Record<number, { cellWidth: number | "auto"; halign?: "center" }> = {
    0: { cellWidth: col0w, halign: "center" },
    1: { cellWidth: col1w },
    2: { cellWidth: col2w, halign: "center" },
  };
  for (let i = 0; i < visibleCols.length; i++) colStyles[3 + i] = { cellWidth: dynW, halign: "center" };

  autoTable(doc, {
    startY: tableStartY,
    head,
    body: dataRows,
    theme: "grid",
    styles: { font: FONT, fontSize: 8, cellPadding: 1.5, overflow: "linebreak" },
    headStyles: { fillColor: C.gray50, textColor: C.gray700, fontStyle: "bold", halign: "center" },
    bodyStyles: tableBodyStyles,
    alternateRowStyles: tableAltRowStyles,
    columnStyles: colStyles,
    didParseCell: (data) => {
      // Print-friendly mode stays plain black-and-white — no pass/fail or
      // formula color coding, so it photocopies/scans cleanly for signing.
      if (printFriendly || data.section !== "body") return;
      const colIdx = data.column.index;
      if (colIdx > 2) {
        const col = visibleCols[colIdx - 3];
        if (col?.type === "formula") {
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.textColor = C.primary;
          data.cell.styles.fillColor = C.primary100;
          return;
        }
        const n = parseFloat(data.cell.text[0]);
        if (!isNaN(n) && col && (col.maxPoints || col.passThreshold)) {
          // Effective pass threshold: explicit value, else 51% of maxPoints.
          const threshold =
            col.passThreshold != null ? col.passThreshold :
            col.maxPoints != null ? col.maxPoints * 0.51 : null;
          if (threshold != null) {
            if (n >= threshold) {
              // Passing — never red. Keep a green/amber gradient by percentage when possible.
              const pct = col.maxPoints ? (n / col.maxPoints) * 100 : 100;
              data.cell.styles.textColor = pct >= 80 ? C.emerald : C.amber;
            } else if (n > 0) {
              data.cell.styles.textColor = C.red;
            }
          }
        }
      }
    },
    didDrawCell: (data) => {
      // Colored top accent on each component column's header cell, tying the
      // table back to the legend above. Columns 0-2 are #/Student/Indeks.
      if (printFriendly || data.section !== "head" || data.column.index <= 2) return;
      const { x, y, width } = data.cell;
      fillRect(doc, x, y, width, 0.9, componentColor(data.column.index - 3));
    },
    margin: { left: marginLeft, right: marginRight },
    pageBreak: "auto",
  });

  if (printFriendly) {
    drawSignatureBlock(doc, pageW);
  } else {
    drawStatisticsPages(doc, pageW, title, statsCols, statistics);
  }

  drawFooter(doc, "Tapiz Sheets");
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
