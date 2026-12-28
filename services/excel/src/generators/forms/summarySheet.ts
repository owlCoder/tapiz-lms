import ExcelJS from "exceljs";
import { C, argb } from "../../core/colors";
import type { QuestionDef, ResponseDef } from "../../schemas/forms.schema";

export function buildSummarySheet(
  ss: ExcelJS.Worksheet,
  title: string,
  questions: QuestionDef[],
  responses: ResponseDef[],
): void {
  ss.mergeCells(1, 1, 1, 4);
  const sTitleCell = ss.getCell(1, 1);
  sTitleCell.value = `Pregled — ${title}`;
  sTitleCell.font = { name: "Calibri", bold: true, size: 14, color: { argb: argb(C.primary!) } };
  sTitleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
  sTitleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ss.getRow(1).height = 28;

  const meta: [string, string | number][] = [
    ["Ukupno odgovora:", responses.length],
    ["Broj pitanja:", questions.length],
    ["Generisano:", new Date().toLocaleString("sr-RS")],
  ];
  let rowIdx = 3;
  for (const [label, value] of meta) {
    const lc = ss.getCell(rowIdx, 1);
    lc.value = label;
    lc.font = { name: "Calibri", bold: true, size: 10 };
    const vc = ss.getCell(rowIdx, 2);
    vc.value = value;
    vc.font = { name: "Calibri", size: 10 };
    rowIdx++;
  }

  rowIdx += 2;
  const choiceQuestions = questions.filter((q) => ["select", "radio", "checkbox"].includes(q.type ?? ""));

  for (const q of choiceQuestions) {
    ss.mergeCells(rowIdx, 1, rowIdx, 4);
    const qHeader = ss.getCell(rowIdx, 1);
    qHeader.value = `Pitanje: ${q.label}`;
    qHeader.font = { name: "Calibri", bold: true, size: 11, color: { argb: argb(C.primary!) } };
    qHeader.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray100!) } };
    qHeader.alignment = { vertical: "middle", horizontal: "left" };
    rowIdx++;

    const freqHeader = ss.addRow(["Opcija", "Broj odgovora", "Procenat"]);
    freqHeader.eachCell((cell) => {
      cell.font = { name: "Calibri", bold: true, size: 9, color: { argb: argb(C.gray700!) } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray50!) } };
      cell.border = { bottom: { style: "medium", color: { argb: argb(C.primary!) } } };
    });
    rowIdx++;

    const freq: Record<string, number> = {};
    responses.forEach((r) => {
      const v = r.answers[q.id];
      const vals = Array.isArray(v) ? v : (v != null ? [String(v)] : []);
      vals.forEach((item) => {
        if (item) freq[String(item)] = (freq[String(item)] ?? 0) + 1;
      });
    });

    const total = responses.length || 1;
    for (const [opt, count] of Object.entries(freq).sort((a, b) => b[1] - a[1])) {
      const pct = `${((count / total) * 100).toFixed(1)}%`;
      const freqRow = ss.addRow([opt, count, pct]);
      freqRow.eachCell((cell) => {
        cell.font = { name: "Calibri", size: 9 };
      });
      rowIdx++;
    }
    rowIdx += 2;
  }

  ss.getColumn(1).width = 40;
  ss.getColumn(2).width = 18;
  ss.getColumn(3).width = 14;
  ss.getColumn(4).width = 10;
}
