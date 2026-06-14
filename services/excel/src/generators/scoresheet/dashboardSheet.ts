import ExcelJS from "exceljs";
import { C, argb } from "../../core/colors";
import type { ColumnDef, RowDef } from "../../schemas/scoresheet.schema";
import type { ColStats } from "../../services/scoresheet.service";

export function buildDashboardSheet(
  ws: ExcelJS.Worksheet,
  visibleCols: ColumnDef[],
  statistics: Record<string, ColStats>,
  rows: RowDef[],
  subjectName?: string,
  academicYear?: string,
): void {
  ws.mergeCells(1, 1, 1, 4);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = `Pregled — ${subjectName ?? "Tabela poena"} ${academicYear ? `(${academicYear})` : ""}`;
  titleCell.font = { name: "Calibri", bold: true, size: 14, color: { argb: argb(C.primary!) } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 28;

  const gradedCols = visibleCols.filter((c) => c.maxPoints && c.maxPoints > 0);
  let totalEarnedPoints = 0;
  let totalMaxPoints = 0;
  let studentPassCount = 0;
  const studentPercentages: number[] = [];

  for (const row of rows) {
    let earned = 0, maxPossible = 0;
    for (const col of gradedCols) {
      const val = row.computedCells?.[col.id];
      const num = parseFloat(String(val));
      if (!isNaN(num) && col.maxPoints) {
        earned += num;
        maxPossible += col.maxPoints;
      }
    }
    if (maxPossible > 0) {
      totalEarnedPoints += earned;
      totalMaxPoints += maxPossible;
      const pct = (earned / maxPossible) * 100;
      studentPercentages.push(pct);
      if (pct >= 60) studentPassCount++;
    }
  }

  const overallAvgPct = totalMaxPoints > 0 ? (totalEarnedPoints / totalMaxPoints) * 100 : 0;
  const overallPassRate = studentPercentages.length
    ? (studentPassCount / studentPercentages.length) * 100
    : 0;

  const kpiLabels = ["Ukupno studenata", "Prosečan uspeh", "Položilo (≥60%)", "Aktivnosti sa poenima"];
  const kpiValues = [
    rows.length,
    `${overallAvgPct.toFixed(1)}%`,
    `${overallPassRate.toFixed(1)}% (${studentPassCount}/${studentPercentages.length})`,
    gradedCols.length,
  ];

  const startRow = 3;
  for (let i = 0; i < kpiLabels.length; i++) {
    ws.getRow(startRow + i).height = 24;

    const lc = ws.getCell(startRow + i, 1);
    lc.value = kpiLabels[i]!;
    lc.font = { name: "Calibri", bold: true, size: 10, color: { argb: argb(C.gray700!) } };
    lc.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray100!) } };
    lc.alignment = { vertical: "middle", horizontal: "left" };
    lc.border = { left: { style: "thin" }, top: { style: "thin" }, bottom: { style: "thin" } };

    const vc = ws.getCell(startRow + i, 2);
    vc.value = kpiValues[i]!;
    vc.font = { name: "Calibri", bold: true, size: 12, color: { argb: argb(C.primary!) } };
    vc.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
    vc.alignment = { vertical: "middle", horizontal: "center" };
    vc.border = { right: { style: "thin" }, top: { style: "thin" }, bottom: { style: "thin" } };
  }

  const perfStartRow = startRow + kpiLabels.length + 2;
  ws.mergeCells(perfStartRow, 1, perfStartRow, 7);
  const perfTitle = ws.getCell(perfStartRow, 1);
  perfTitle.value = "Pregled po studentima (samo bodovne aktivnosti)";
  perfTitle.font = { name: "Calibri", bold: true, size: 11, color: { argb: argb(C.primary!) } };
  perfTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray100!) } };
  perfTitle.alignment = { vertical: "middle", horizontal: "left" };

  const headerRowWs = ws.addRow(["#", "Student", "Indeks", "Ukupno poena", "Maksimum", "Procenat", "Status"]);
  headerRowWs.eachCell((cell, colIdx) => {
    cell.font = { name: "Calibri", bold: true, size: 9, color: { argb: argb(C.gray700!) } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray50!) } };
    cell.alignment = { vertical: "middle", horizontal: colIdx <= 2 ? "left" : "center" };
    cell.border = { bottom: { style: "medium", color: { argb: argb(C.primary!) } } };
  });

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    let earned = 0, maxPossible = 0;
    for (const col of gradedCols) {
      const val = row.computedCells?.[col.id];
      const num = parseFloat(String(val));
      if (!isNaN(num) && col.maxPoints) {
        earned += num;
        maxPossible += col.maxPoints;
      }
    }
    const pct = maxPossible > 0 ? (earned / maxPossible) * 100 : null;
    let status = "N/A";
    let statusColor = C.gray500!;
    if (pct !== null) {
      if (pct >= 60) { status = "Položio"; statusColor = C.emerald!; }
      else if (pct >= 40) { status = "Uslovno"; statusColor = C.amber!; }
      else { status = "Pao"; statusColor = C.red!; }
    }

    const dataRow = ws.addRow([
      i + 1,
      row.studentName ?? "",
      row.indexNumber ?? "",
      maxPossible > 0 ? earned.toFixed(2) : "-",
      maxPossible > 0 ? maxPossible.toFixed(2) : "-",
      pct !== null ? `${pct.toFixed(2)}%` : "-",
      status,
    ]);
    dataRow.eachCell((cell, colIdx) => {
      cell.font = { name: "Calibri", size: 9 };
      cell.alignment = { vertical: "middle", horizontal: colIdx <= 2 ? "left" : "center" };
      cell.border = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } };
      if (colIdx === 7) cell.font = { ...cell.font, color: { argb: argb(statusColor) }, bold: true };
      if (i % 2 === 1) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray50!) } };
    });
  }

  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 32;
  ws.getColumn(3).width = 18;
  ws.getColumn(4).width = 14;
  ws.getColumn(5).width = 14;
  ws.getColumn(6).width = 14;
  ws.getColumn(7).width = 16;

  void statistics;
}
