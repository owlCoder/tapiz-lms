import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C } from "../core/colors";
import { formatDateTime } from "../helpers/text";
import {
  drawPageHeader, drawFooter, kpiCards, sessionBars,
  sectionTitle, fillRect, strokeRect,
  tableHeadStyles, tableBodyStyles, tableAltRowStyles,
  registerFonts, FONT,
} from "../helpers/pdf";
import type { AttendancesBody } from "../schemas/attendances.schema";
import type { AttendanceStats } from "../services/attendances.service";

export function generateAttendancesPdf(
  body: AttendancesBody,
  stats: AttendanceStats,
): Uint8Array {
  const { attendances, subject } = body;
  const { sessionCounts, sessionNums, uniqueStudents, avgPerSession } = stats;

  const doc   = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  drawPageHeader(
    doc, pageW,
    "Evidencija prisustva",
    `${subject.name} (${subject.code}) · ${attendances.length} zapisa`,
  );
  let y = 32;

  y = kpiCards(doc, pageW, y, [
    { label: "Ukupno zapisa",    value: String(attendances.length), color: C.primary },
    { label: "Razlicitih stud.", value: String(uniqueStudents),     color: C.blue },
    { label: "Termina",          value: String(sessionNums.length), color: C.gray700 },
    { label: "Prosek / termin",  value: String(avgPerSession),      color: C.emerald },
  ]);

  if (sessionNums.length > 0) {
    sectionTitle(doc, y, "Odaziv po terminu");
    y += 8;
    fillRect(doc, 9, y, pageW - 18, 48, C.white);
    strokeRect(doc, 9, y, pageW - 18, 48, C.gray200);
    y += 8;
    y = sessionBars(
      doc, pageW, y,
      sessionNums.map((n) => ({ sessionNumber: String(n), count: String(sessionCounts[n]) })),
      uniqueStudents,
    );
    y += 6;
  }

  if (y > 200) {
    doc.addPage();
    drawPageHeader(doc, pageW, "Evidencija prisustva (nastavak)", "");
    y = 32;
  }

  sectionTitle(doc, y, "Detaljna evidencija");
  y += 8;

  const bodyRows = [...attendances]
    .sort((a, b) => (a.student?.lastName ?? "").localeCompare(b.student?.lastName ?? ""))
    .map((a) => [
      `${a.student?.lastName ?? ""} ${a.student?.firstName ?? ""}`,
      `${a.student?.smer ?? ""} ${a.student?.indexNumber ?? ""}/${a.student?.enrollmentYear ?? ""}`,
      `T${a.session?.sessionNumber ?? "?"}`,
      a.session?.sessionType ?? "",
      a.recordedAt ? formatDateTime(a.recordedAt) : "-",
    ]);

  autoTable(doc, {
    startY: y,
    head: [["Student", "Indeks", "Termin", "Tip termina", "Evidentirano"]],
    body: bodyRows,
    headStyles: tableHeadStyles,
    bodyStyles: tableBodyStyles,
    alternateRowStyles: tableAltRowStyles,
    columnStyles: {
      0: { cellWidth: 48 },
      1: { cellWidth: 32, font: FONT, fontSize: 7 },
      2: { cellWidth: 16, halign: "center" },
      3: { cellWidth: 30, halign: "center" },
      4: { cellWidth: "auto", halign: "center" },
    },
    didParseCell: (data) => {
      if (data.section !== "body") return;
      if (data.column.index === 2) {
        data.cell.styles.textColor = C.primary;
        data.cell.styles.fillColor = C.primary50;
        data.cell.styles.fontStyle = "bold";
      }
      if (data.column.index === 3) {
        const type = data.cell.text[0];
        if (type === "Predavanja")                data.cell.styles.textColor = C.blue;
        else if (type === "Racunarske vezbe")     data.cell.styles.textColor = C.primary;
        else if (type === "Auditorne vezbe")      data.cell.styles.textColor = C.amber;
        else if (type === "Laboratorijske vezbe") data.cell.styles.textColor = C.emerald;
        data.cell.styles.fontStyle = "bold";
      }
    },
    margin: { left: 12, right: 12 },
  });

  drawFooter(doc, "Tapiz Attendance");
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
