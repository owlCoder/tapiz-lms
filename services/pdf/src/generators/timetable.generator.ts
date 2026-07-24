import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { drawPageHeader, drawFooter, tableHeadStyles, tableBodyStyles, tableAltRowStyles, registerFonts, FONT } from "../helpers/pdf";
import { C } from "../core/colors";
import type { TimetableBody } from "../schemas/timetable.schema";

const DAY_LABELS = ["", "Ponedeljak", "Utorak", "Sreda", "Četvrtak", "Petak", "Subota", "Nedelja"];

const SESSION_TYPE_LABELS: Record<string, string> = {
  lecture: "Predavanje",
  exercise_computer: "Računarske vežbe",
  exercise_auditory: "Auditorne vežbe",
  other: "Ostalo",
};

export function generateTimetablePdf(body: TimetableBody): Uint8Array {
  const { studyProgramLabel, semester, academicYear, rows } = body;

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  drawPageHeader(
    doc, pageW,
    "Raspored nastave",
    `${studyProgramLabel} · semestar ${semester} · ${academicYear}`,
  );

  const sorted = [...rows].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));

  const body_ = sorted.map((r) => [
    DAY_LABELS[r.dayOfWeek] ?? String(r.dayOfWeek),
    r.groupLabel || "—",
    `${r.startTime}–${r.endTime}`,
    r.roomName || "—",
    SESSION_TYPE_LABELS[r.sessionType] ?? r.sessionType,
    r.subjectName,
    r.instructorNames || "—",
  ]);

  autoTable(doc, {
    startY: 28,
    margin: { left: 9, right: 9 },
    head: [["Dan", "Grupa", "Od-Do", "Učionica", "Vrsta nastave", "Predmet", "Izvođač"]],
    body: body_,
    headStyles: tableHeadStyles,
    bodyStyles: tableBodyStyles,
    alternateRowStyles: tableAltRowStyles,
    styles: { font: FONT, cellPadding: 2 },
    theme: "grid",
  });

  if (sorted.length === 0) {
    doc.setFontSize(9);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray500);
    doc.text("Nema termina u ovoj verziji rasporeda.", pageW / 2, 40, { align: "center" });
  }

  drawFooter(doc, "Tapiz Labs");

  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
