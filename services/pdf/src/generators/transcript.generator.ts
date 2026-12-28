import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C } from "@stative/service-kit/palette";
import {
  drawPageHeader, drawFooter, kpiCards, sectionTitle,
  tableHeadStyles, tableBodyStyles, tableAltRowStyles,
  registerFonts,
} from "../helpers/pdf";
import type { TranscriptBody } from "../schemas/transcript.schema";

export function generateTranscriptPdf(body: TranscriptBody): Uint8Array {
  const { student, subjects } = body;

  const doc   = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  drawPageHeader(
    doc, pageW,
    "Uverenje o polozenim predmetima",
    student.indexNumber ? `${student.name} (${student.indexNumber})` : student.name,
  );
  let y = 32;

  const overallAttended = subjects.reduce((sum, s) => sum + s.attendedAllTime, 0);
  const overallTotal    = subjects.reduce((sum, s) => sum + s.totalSessionsAllTime, 0);
  const overallPct      = overallTotal > 0 ? Math.round((overallAttended / overallTotal) * 100) : 0;
  const heldExams       = subjects.reduce((sum, s) => sum + s.examsPassed, 0);

  y = kpiCards(doc, pageW, y, [
    { label: "Predmeta",          value: String(subjects.length), color: C.primary },
    { label: "Ukupno prisustvo",  value: `${overallPct}%`,        color: overallPct >= 75 ? C.emerald : C.amber },
    { label: "Odrzanih rokova",   value: String(heldExams),       color: C.blue },
  ]);
  y += 8;

  sectionTitle(doc, y, "Pregled po predmetima");
  y += 6;

  const bodyRows = subjects.map((s) => {
    const pct = s.totalSessionsAllTime > 0
      ? Math.round((s.attendedAllTime / s.totalSessionsAllTime) * 100)
      : 0;
    return [
      `${s.subjectName} (${s.subjectCode})`,
      String(s.sheetCount),
      `${s.attendedAllTime}/${s.totalSessionsAllTime} (${pct}%)`,
      String(s.examsPassed),
      String(s.examsUpcoming),
    ];
  });

  autoTable(doc, {
    startY: y,
    head: [["Predmet", "Tabele", "Prisustvo", "Odrzani rokovi", "Predstojeci rokovi"]],
    body: bodyRows,
    headStyles: tableHeadStyles,
    bodyStyles: tableBodyStyles,
    alternateRowStyles: tableAltRowStyles,
    columnStyles: {
      0: { cellWidth: 70 },
      1: { cellWidth: 20, halign: "center" },
      2: { cellWidth: 40, halign: "center" },
      3: { cellWidth: 24, halign: "center" },
      4: { cellWidth: "auto", halign: "center" },
    },
    margin: { left: 12, right: 12 },
  });

  drawFooter(doc);
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
