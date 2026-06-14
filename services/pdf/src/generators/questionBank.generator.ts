import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C } from "../core/colors";
import {
  drawPageHeader, drawFooter, sectionTitle,
  tableBodyStyles, tableAltRowStyles,
  registerFonts, FONT,
} from "../helpers/pdf";
import type { QuestionBankBody, Question } from "../schemas/questionBank.schema";

const TYPE_LABEL: Record<string, string> = {
  single:     "Jedan tačan odgovor",
  multiple:   "Više tačnih odgovora",
  truefalse:  "Tačno/Netačno",
};

function renderQuestion(
  doc: jsPDF,
  q: Question,
  qi: number,
  includeAnswers: boolean,
  pageW: number,
  margin: number,
  yRef: { y: number },
): void {
  const qNum       = `${qi + 1}.`;
  const qText      = q.text ?? "";
  const typeLabel  = TYPE_LABEL[q.type] ?? q.type;
  const pointsLabel = `${q.points} bod/a`;
  const lineH      = 5;
  const rightReserved = includeAnswers ? 24 : 0;
  const textLines  = doc.splitTextToSize(qText, pageW - margin * 2 - 12 - rightReserved) as string[];
  const qHeaderH   = 7 + textLines.length * lineH + 2;

  if (yRef.y + qHeaderH > doc.internal.pageSize.getHeight() - 18) {
    doc.addPage();
    yRef.y = 18;
  }

  doc.setFillColor(...C.gray50);
  doc.rect(margin, yRef.y, pageW - margin * 2, qHeaderH, "F");
  doc.setDrawColor(...C.gray200);
  doc.setLineWidth(0.2);
  doc.rect(margin, yRef.y, pageW - margin * 2, qHeaderH, "S");
  doc.setFillColor(...C.primary);
  doc.rect(margin, yRef.y, 2.5, qHeaderH, "F");

  doc.setFontSize(9);
  doc.setFont(FONT, "bold");
  doc.setTextColor(...C.gray700);
  doc.text(qNum, margin + 5, yRef.y + 5.5);

  if (includeAnswers) {
    doc.setFontSize(6);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.primary);
    doc.text(typeLabel, pageW - margin - 2, yRef.y + 3.5, { align: "right" });
    doc.setFontSize(6);
    doc.setTextColor(...C.gray500);
    doc.text(pointsLabel, pageW - margin - 2, yRef.y + 7, { align: "right" });
  }

  doc.setFontSize(8.5);
  doc.setFont(FONT, "normal");
  doc.setTextColor(...C.gray800);
  const textX = margin + 12;
  const textW = pageW - margin * 2 - 12 - rightReserved;
  const wrappedLines = doc.splitTextToSize(qText, textW) as string[];
  wrappedLines.forEach((line: string, li: number) => {
    doc.text(line, textX, yRef.y + 5.5 + li * lineH);
  });

  yRef.y += qHeaderH + (includeAnswers ? 1 : 0);

  if (q.options && q.options.length > 0 && includeAnswers) {
    const optRows = q.options.map((opt, oi) => [
      opt.is_correct ? "✓" : String.fromCharCode(65 + oi),
      opt.text ?? "",
    ]);

    autoTable(doc, {
      startY: yRef.y,
      margin: { left: margin + 4, right: margin + 4 },
      head: [],
      body: optRows,
      styles: {
        ...tableBodyStyles,
        fontSize: 8,
        cellPadding: { top: 2, bottom: 2, left: 3, right: 3 },
      },
      columnStyles: {
        0: { cellWidth: 8, halign: "center", fontStyle: "bold", textColor: C.emerald },
        1: { cellWidth: "auto" },
      },
      alternateRowStyles: tableAltRowStyles,
      didParseCell: (data) => {
        if (data.column.index === 0 && data.cell.raw === "✓") {
          data.cell.styles.textColor = C.emerald;
          data.cell.styles.fontStyle = "bold";
        } else if (data.column.index === 0) {
          data.cell.styles.textColor = C.gray500;
        }
      },
    });

    yRef.y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 2;
  }

  if (q.explanation) {
    const expText  = q.explanation;
    const expLines = doc.splitTextToSize(`Objasnjenje: ${expText}`, pageW - margin * 2 - 10) as string[];
    const expH     = expLines.length * 4 + 4;

    if (yRef.y + expH > doc.internal.pageSize.getHeight() - 18) {
      doc.addPage();
      yRef.y = 18;
    }

    doc.setFillColor(...C.primary50);
    doc.rect(margin + 4, yRef.y, pageW - margin * 2 - 8, expH, "F");
    doc.setFontSize(7);
    doc.setFont(FONT, "italic");
    doc.setTextColor(...C.gray500);
    expLines.forEach((line: string, li: number) => {
      doc.text(line, margin + 7, yRef.y + 3.5 + li * 4);
    });
    yRef.y += expH + 2;
  }

  yRef.y += includeAnswers ? 4 : 1;

  if (yRef.y > doc.internal.pageSize.getHeight() - 18) {
    doc.addPage();
    yRef.y = 18;
  }
}

export function generateQuestionBankPdf(body: QuestionBankBody): Uint8Array {
  const { title, includeAnswers = true, questions } = body;
  const margin = 9;

  const doc   = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  drawPageHeader(doc, pageW, title, `${questions.length} pitanje/a`);

  const yRef = { y: 28 };
  sectionTitle(doc, yRef.y, "Pitanja");
  yRef.y += 10;

  for (let qi = 0; qi < questions.length; qi++) {
    renderQuestion(doc, questions[qi]!, qi, includeAnswers, pageW, margin, yRef);
  }

  drawFooter(doc, "Tapiz Question Bank");
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
