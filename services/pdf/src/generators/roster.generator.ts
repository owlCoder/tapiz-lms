import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C } from "@stative/service-kit/palette";
import { formatDate } from "../helpers/text";
import {
  drawPageHeader, drawFooter, sectionTitle,
  tableHeadStyles, tableBodyStyles,
  registerFonts, FONT,
} from "../helpers/pdf";
import type { RosterBody } from "../schemas/roster.schema";

/** Roomy enough to sign inside; the whole point of the sheet is that it is written on. */
const SIGNATURE_ROW_HEIGHT = 9;

/**
 * Blank sign-in sheet for paper attendance.
 *
 * Deliberately *not* a variant of the attendance report: that one is a record of what was scanned,
 * this one is an empty form. Three consequences shape the layout below:
 *
 *  - No zebra striping and no fill. Alternating grey backgrounds cost toner and make pen harder to
 *    read; the report can afford them, a form cannot.
 *  - Tall rows with a wide empty signature column, sized for handwriting rather than for fitting
 *    the most rows per page.
 *  - Row numbers, so a half-legible signature can still be tied back to a line when the sheet is
 *    later transcribed into the system.
 */
export function generateRosterPdf(body: RosterBody): Uint8Array {
  const { subject, session, students, blankRows = 5 } = body;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  const sessionLabel = session?.sessionNumber != null ? `T${session.sessionNumber}` : "";
  const typeLabel = session?.sessionType ?? "";
  const subtitle = [subject.name && `${subject.name} (${subject.code})`, sessionLabel, typeLabel]
    .filter(Boolean)
    .join(" · ");

  drawPageHeader(doc, pageW, "Lista prisustva", subtitle);
  let y = 30;

  /*
   * Date and signature lines for the person running the session. Drawn as rules rather than filled
   * text even when `heldAt` is known, so a sheet printed in advance can still be corrected by hand
   * if the session moves.
   */
  doc.setFontSize(8);
  doc.setFont(FONT, "normal");
  doc.setTextColor(...C.gray700);

  const dateText = session?.heldAt ? formatDate(session.heldAt) : "";
  doc.text("Datum:", 9, y);
  doc.setDrawColor(...C.gray400);
  doc.setLineWidth(0.2);
  doc.line(22, y + 1, 62, y + 1);
  if (dateText) doc.text(dateText, 24, y);

  doc.text("Nastavnik:", 74, y);
  doc.line(93, y + 1, pageW - 9, y + 1);

  y += 10;

  sectionTitle(doc, y, "Studenti");
  y += 6;

  const rows = [...students]
    .sort((a, b) => (a.lastName ?? "").localeCompare(b.lastName ?? ""))
    .map((s, index) => [
      String(index + 1),
      `${s.lastName ?? ""} ${s.firstName ?? ""}`.trim(),
      `${s.smer ?? ""} ${s.indexNumber ?? ""}${s.enrollmentYear ? `/${s.enrollmentYear}` : ""}`.trim(),
      "",
    ]);

  // Unnumbered: these lines are for people not on the roster, so a number would imply an
  // expected count that does not exist.
  for (let i = 0; i < blankRows; i++) rows.push(["", "", "", ""]);

  autoTable(doc, {
    startY: y,
    head: [["#", "Student", "Indeks", "Potpis"]],
    body: rows,
    headStyles: tableHeadStyles,
    bodyStyles: { ...tableBodyStyles, minCellHeight: SIGNATURE_ROW_HEIGHT },
    // Every cell keeps a visible border: on a form the grid *is* the writing guide, unlike the
    // report where light horizontal rules are enough.
    styles: { lineColor: C.gray300, lineWidth: 0.15 },
    margin: { left: 9, right: 9 },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 62 },
      2: { cellWidth: 42 },
      3: { cellWidth: "auto" },
    },
    // A form must not carry the report's zebra fill; see the note above.
    alternateRowStyles: {},
    didDrawPage: () => {
      // autoTable paginates on its own, so continuation pages need the header redrawn.
      if (doc.getCurrentPageInfo().pageNumber > 1) {
        drawPageHeader(doc, pageW, "Lista prisustva (nastavak)", subtitle);
      }
    },
  });

  const endY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

  /*
   * Totals line, left blank for the person collecting the sheet. Written as rules rather than a
   * computed count because the count is not knowable until the sheet comes back.
   */
  if (endY < doc.internal.pageSize.getHeight() - 30) {
    doc.setFontSize(8);
    doc.setTextColor(...C.gray700);
    doc.text("Ukupno prisutnih:", 9, endY + 10);
    doc.setDrawColor(...C.gray400);
    doc.line(41, endY + 11, 66, endY + 11);

    doc.text("Potpis nastavnika:", 90, endY + 10);
    doc.line(124, endY + 11, pageW - 9, endY + 11);
  }

  drawFooter(doc);
  return doc.output("arraybuffer") as unknown as Uint8Array;
}
