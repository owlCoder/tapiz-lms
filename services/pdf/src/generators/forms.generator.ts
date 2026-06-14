import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  drawPageHeader, drawFooter,
  tableHeadStyles, tableBodyStyles, tableAltRowStyles,
  registerFonts, FONT,
} from "../helpers/pdf";
import type { FormsBody } from "../schemas/forms.schema";
import { buildFormsColumnStyles, buildFormsTableBody, buildFormsTitle } from "./formsHelpers";

export function generateFormsPdf(body: FormsBody): Uint8Array {
  const { questions, responses } = body;
  const { title, subtitle } = buildFormsTitle(body);

  const doc   = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  drawPageHeader(
    doc, pageW,
    title,
    subtitle,
  );

  const head = [["#", "Datum", ...questions.map((q) => q.label)]];
  const tableBody = buildFormsTableBody(body);
  const colStyles = buildFormsColumnStyles(questions.length, pageW);

  autoTable(doc, {
    startY: 32,
    head,
    body: tableBody,
    theme: "grid",
    styles: { font: FONT, fontSize: 8, cellPadding: 2, overflow: "linebreak" },
    headStyles: tableHeadStyles,
    bodyStyles: tableBodyStyles,
    alternateRowStyles: tableAltRowStyles,
    columnStyles: colStyles,
    margin: { left: 12, right: 12 },
  });

  drawFooter(doc, "Tapiz Forms");
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
