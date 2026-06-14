import { jsPDF } from "jspdf";
import { C } from "../core/colors";
import { drawHeaderBrand, fillRect, FONT } from "../helpers/pdf";
import type { DocumentPdfFooter, DocumentPdfHeader } from "../schemas/document.schema";

const MARGIN_X = 16;
const FOOTER_EDGE = 9;

export function drawDocumentHeader(
  doc: jsPDF,
  pageW: number,
  title: string,
  header?: DocumentPdfHeader,
  showTitle = true,
): number {
  let y = 14;
  const lines = [header?.universityName, header?.facultyName].filter(Boolean) as string[];
  const sub = [header?.subjectName, header?.academicYear].filter(Boolean).join(" · ");

  fillRect(doc, 0, 0, 3, 26, C.primary);
  drawHeaderBrand(doc, pageW - MARGIN_X, 9, "DOCS");

  doc.setFont(FONT, "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C.gray700);
  for (const line of lines) {
    doc.text(line, MARGIN_X, y, { maxWidth: pageW - MARGIN_X * 2 });
    y += 4.5;
  }

  if (sub) {
    doc.setFont(FONT, "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.gray500);
    doc.text(sub, MARGIN_X, y);
    y += 4.5;
  }

  if (showTitle) {
    doc.setFont(FONT, "bold");
    doc.setFontSize(15);
    doc.setTextColor(...C.gray900);
    y = Math.max(y, 20);
    doc.text(title, MARGIN_X, y, { maxWidth: pageW - MARGIN_X * 2 });
    y += 3;
  }

  doc.setDrawColor(...C.gray200);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_X, y, pageW - MARGIN_X, y);

  return y + 6;
}

function formatPageNumber(
  page: number,
  total: number,
  format?: "plain" | "withTotal" | "withLabel",
): string {
  if (format === "plain") return `${page}`;
  if (format === "withLabel") return `Strana ${page} / ${total}`;
  return `${page} / ${total}`;
}

function drawAlignedFooterText(
  doc: jsPDF,
  text: string,
  align: "left" | "center" | "right",
  pageW: number,
  pageH: number,
): void {
  const baseline = pageH - 4;
  if (align === "center") {
    doc.text(text, pageW / 2, baseline, { align: "center" });
  } else if (align === "right") {
    doc.text(text, pageW - FOOTER_EDGE, baseline, { align: "right" });
  } else {
    doc.text(text, FOOTER_EDGE, baseline, { align: "left" });
  }
}

export function drawDocumentFooter(doc: jsPDF, footer?: DocumentPdfFooter): void {
  const totalPages = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  const pageH = doc.internal.pageSize.getHeight();
  const pageW = doc.internal.pageSize.getWidth();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...C.gray200);
    doc.setLineWidth(0.3);
    doc.line(9, pageH - 9, pageW - 9, pageH - 9);

    if (footer?.customText) {
      doc.setFontSize(6.5);
      doc.setFont(FONT, "normal");
      doc.setTextColor(...C.gray400);
      drawAlignedFooterText(doc, footer.customText, footer.customTextAlign ?? "left", pageW, pageH);
    }

    if (footer?.showPageNumber) {
      doc.setFont(FONT, "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(...C.gray400);
      drawAlignedFooterText(
        doc,
        formatPageNumber(i, totalPages, footer.pageNumberFormat),
        footer.pageNumberAlign ?? "right",
        pageW,
        pageH,
      );
    }
  }
}
