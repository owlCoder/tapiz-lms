import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C } from "../core/colors";
import { formatDate } from "../helpers/text";
import {
  drawPageHeader, drawFooter, sectionTitle, kpiCards,
  tableHeadStyles, tableBodyStyles, tableAltRowStyles,
  registerFonts, FONT,
} from "../helpers/pdf";
import type { QuizScoresBody } from "../schemas/quizScores.schema";

export function generateQuizScoresPdf(body: QuizScoresBody): Uint8Array {
  const { bankName, rows } = body;

  const doc   = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 9;

  drawPageHeader(
    doc,
    pageW,
    bankName,
    "Pregled poena kvizova",
  );

  let y = 28;

  // ── KPI cards ──────────────────────────────────────────────────
  const totalAttempts = rows.length;
  const scoredRows    = rows.filter((r) => r.maxScore > 0);
  const avgPct        = scoredRows.length > 0
    ? scoredRows.reduce((sum, r) => sum + (r.score / r.maxScore) * 100, 0) / scoredRows.length
    : 0;
  const quizCount     = new Set(rows.map((r) => r.quizTitle)).size;

  y = kpiCards(doc, pageW, y, [
    { label: "Ukupno pokusaja", value: String(totalAttempts), color: C.primary },
    { label: "Kvizova",         value: String(quizCount),     color: C.primary300 },
    { label: "Prosjecan rezultat", value: avgPct > 0 ? `${avgPct.toFixed(1)}%` : "-", color: C.emerald },
  ]);

  // ── Table ──────────────────────────────────────────────────────
  sectionTitle(doc, y, "Poeni po studentima");
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[
      "Index",
      "Ime i prezime",
      "Kviz",
      "Poeni",
      "Max",
      "%",
      "Predato",
    ]],
    body: rows.map((r) => {
      const pct = r.maxScore > 0 ? ((r.score / r.maxScore) * 100).toFixed(1) + "%" : "-";
      const dateStr = r.submittedAt
        ? formatDate(r.submittedAt)
        : "-";
      return [
        r.studentIndex,
        `${r.lastName} ${r.firstName}`,
        r.quizTitle,
        r.score.toFixed(2),
        r.maxScore.toFixed(2),
        pct,
        dateStr,
      ];
    }),
    headStyles: tableHeadStyles,
    bodyStyles: tableBodyStyles,
    alternateRowStyles: tableAltRowStyles,
    columnStyles: {
      0: { cellWidth: 28, halign: "center" },
      1: { cellWidth: 48 },
      2: { cellWidth: "auto" },
      3: { cellWidth: 18, halign: "right" },
      4: { cellWidth: 18, halign: "right" },
      5: { cellWidth: 16, halign: "right" },
      6: { cellWidth: 28, halign: "center" },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index === 5) {
        const val = parseFloat(String(data.cell.raw));
        if (!isNaN(val)) {
          data.cell.styles.textColor = val >= 50 ? C.emerald : C.red;
          data.cell.styles.fontStyle = "bold";
        }
      }
    },
  });

  drawFooter(doc, "Tapiz Quiz");
  return doc.output("arraybuffer") as unknown as Uint8Array;
}
