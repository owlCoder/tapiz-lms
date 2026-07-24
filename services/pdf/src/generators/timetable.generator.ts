import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { drawPageHeader, drawFooter, sectionTitle, tableHeadStyles, tableBodyStyles, tableAltRowStyles, registerFonts, FONT } from "../helpers/pdf";
import { C } from "../core/colors";
import type { TimetableBody, TimetableRow } from "../schemas/timetable.schema";

const DAY_LABELS = ["", "Ponedeljak", "Utorak", "Sreda", "Četvrtak", "Petak", "Subota", "Nedelja"];

const SESSION_TYPE_LABELS: Record<string, string> = {
  lecture: "Predavanje",
  exercise_computer: "Računarske vežbe",
  exercise_auditory: "Auditorne vežbe",
  other: "Ostalo",
};

const TOP_MARGIN = 28;
const BOTTOM_MARGIN = 16;
const DAY_HEADER_H = 8;
const DAY_GAP = 6;

export function generateTimetablePdf(body: TimetableBody): Uint8Array {
  const { studyProgramLabel, semester, academicYear, rows } = body;

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  drawPageHeader(
    doc, pageW,
    "Raspored nastave",
    `${studyProgramLabel} · semestar ${semester} · ${academicYear}`,
  );

  const sorted = [...rows].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));

  if (sorted.length === 0) {
    doc.setFontSize(9);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray500);
    doc.text("Nema termina u ovoj verziji rasporeda.", pageW / 2, 40, { align: "center" });
    drawFooter(doc, "Tapiz Labs");
    return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
  }

  const byDay = new Map<number, TimetableRow[]>();
  for (const r of sorted) {
    const list = byDay.get(r.dayOfWeek) ?? [];
    list.push(r);
    byDay.set(r.dayOfWeek, list);
  }

  let y = TOP_MARGIN;
  for (const [dayOfWeek, dayRows] of [...byDay.entries()].sort((a, b) => a[0] - b[0])) {
    // A day section needs room for its header plus at least one row before starting fresh on
    // this page — otherwise the header would print alone at the bottom, orphaned from its table.
    if (y + DAY_HEADER_H + 12 > pageH - BOTTOM_MARGIN) {
      doc.addPage();
      y = TOP_MARGIN;
    }

    sectionTitle(doc, y + 4, DAY_LABELS[dayOfWeek] ?? String(dayOfWeek));
    y += DAY_HEADER_H;

    const tableBody = dayRows.map((r) => [
      r.groupLabel || "—",
      `${r.startTime}–${r.endTime}`,
      r.roomName || "—",
      SESSION_TYPE_LABELS[r.sessionType] ?? r.sessionType,
      r.subjectName,
      r.instructorNames || "—",
    ]);

    autoTable(doc, {
      startY: y,
      margin: { left: 9, right: 9, bottom: BOTTOM_MARGIN },
      head: [["Grupa", "Od-Do", "Učionica", "Vrsta nastave", "Predmet", "Izvođač"]],
      body: tableBody,
      headStyles: tableHeadStyles,
      bodyStyles: tableBodyStyles,
      alternateRowStyles: tableAltRowStyles,
      styles: { font: FONT, cellPadding: 2 },
      theme: "grid",
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + DAY_GAP;
  }

  drawFooter(doc, "Tapiz Labs");

  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
