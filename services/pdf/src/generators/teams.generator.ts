import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  drawFooter, drawPageHeader,
  tableHeadStyles, tableBodyStyles, tableAltRowStyles,
  registerFonts, FONT,
} from "../helpers/pdf";
import type { TeamsPdfBody } from "../schemas/teams.schema";

export function generateTeamsPdf(body: TeamsPdfBody): Uint8Array {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  drawPageHeader(
    doc,
    pageW,
    body.subjectName,
    `Tapiz Boards · izvoz timova · ${body.academicYear} · ${body.teamsCount} timova`,
  );

  autoTable(doc, {
    startY: 32,
    head: [["Tim", "Broj indeksa", "Ime i prezime", "GitHub link"]],
    body: body.teams.map((team) => [
      team.team,
      team.indices.join("\n"),
      team.fullNames.join("\n"),
      team.github,
    ]),
    theme: "grid",
    styles: { font: FONT, fontSize: 8, cellPadding: 2, overflow: "linebreak" },
    headStyles: tableHeadStyles,
    bodyStyles: tableBodyStyles,
    alternateRowStyles: tableAltRowStyles,
    margin: { left: 12, right: 12 },
    columnStyles: {
      0: { cellWidth: 38 },
      1: { cellWidth: 38 },
      2: { cellWidth: 62 },
      3: { cellWidth: pageW - 12 - 12 - 38 - 38 - 62 },
    },
  });

  drawFooter(doc, "Tapiz Boards");
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
