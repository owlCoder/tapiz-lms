import ExcelJS from "exceljs";
import { C, argb } from "../../core/colors";
import type { QuestionDef, ResponseDef } from "../../schemas/forms.schema";

export function buildResponsesSheet(
  ws: ExcelJS.Worksheet,
  title: string,
  questions: QuestionDef[],
  responses: ResponseDef[],
): void {
  const titleRow = ws.addRow([title]);
  titleRow.height = 28;
  const titleCell = titleRow.getCell(1);
  titleCell.font = { name: "Calibri", bold: true, size: 14, color: { argb: argb(C.primary!) } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.mergeCells(1, 1, 1, questions.length + 2);

  const headerRow = ws.addRow(["#", "Datum", ...questions.map((q) => q.label)]);
  headerRow.height = 22;
  headerRow.eachCell((cell, colNumber) => {
    cell.font = { name: "Calibri", bold: true, size: 10, color: { argb: argb(C.gray700!) } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray50!) } };
    cell.alignment = { vertical: "middle", horizontal: colNumber <= 2 ? "left" : "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: argb(C.gray200!) } },
      bottom: { style: "medium", color: { argb: argb(C.primary!) } },
      left: { style: "thin", color: { argb: argb(C.gray200!) } },
      right: { style: "thin", color: { argb: argb(C.gray200!) } },
    };
  });

  responses.forEach((r, idx) => {
    const dateStr = new Date(r.submittedAt).toLocaleString("sr-RS", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
    const values = questions.map((q) => {
      const v = r.answers[q.id];
      if (Array.isArray(v)) return v.filter(Boolean).join(", ");
      return v != null ? String(v) : "";
    });

    const dataRow = ws.addRow([idx + 1, dateStr, ...values]);
    dataRow.height = 18;
    dataRow.eachCell((cell, colNumber) => {
      cell.font = { name: "Calibri", size: 10 };
      cell.alignment = { vertical: "middle", horizontal: "left", wrapText: false };
      cell.border = {
        top: { style: "thin", color: { argb: argb(C.gray200!) } },
        bottom: { style: "thin", color: { argb: argb(C.gray200!) } },
        left: { style: "thin", color: { argb: argb(C.gray200!) } },
        right: { style: "thin", color: { argb: argb(C.gray200!) } },
      };
      if (idx % 2 === 0) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray50!) } };
      }
      if (colNumber <= 2) {
        cell.alignment = { ...cell.alignment, horizontal: "left" };
      }
    });
  });

  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 18;
  questions.forEach((_, i) => { ws.getColumn(i + 3).width = 32; });
}
