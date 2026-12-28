import ExcelJS from "exceljs";
import { C, argb } from "../../core/colors";
import type { ColumnDef, RowDef } from "../../schemas/scoresheet.schema";
import type { ColStats } from "../../services/scoresheet.service";

export function buildStatisticsSheet(
  ws: ExcelJS.Worksheet,
  visibleCols: ColumnDef[],
  statistics: Record<string, ColStats>,
  rows: RowDef[],
  subjectName?: string,
  academicYear?: string,
): void {
  ws.mergeCells(1, 1, 1, 6);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = `Statistike — ${subjectName ?? "Tabela poena"} ${academicYear ? `(${academicYear})` : ""}`;
  titleCell.font = { name: "Calibri", bold: true, size: 14, color: { argb: argb(C.primary!) } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
  titleCell.alignment = { vertical: "middle", horizontal: "center" };
  ws.getRow(1).height = 28;

  ws.getCell(3, 1).value = "Ukupan broj studenata:";
  ws.getCell(3, 2).value = rows.length;
  ws.getCell(3, 1).font = { name: "Calibri", bold: true, size: 10 };
  ws.getCell(3, 2).font = { name: "Calibri", size: 10 };

  let currentRow = 5;

  for (const col of visibleCols) {
    const stats = statistics[col.id]!;
    const hasData = stats.count > 0;
    const maxPts = col.maxPoints ? `(max ${col.maxPoints})` : "";

    ws.mergeCells(currentRow, 1, currentRow, 6);
    const headerCell = ws.getCell(currentRow, 1);
    headerCell.value = `${col.name} ${maxPts}`;
    headerCell.font = { name: "Calibri", bold: true, size: 11, color: { argb: argb(C.primary!) } };
    headerCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray100!) } };
    headerCell.alignment = { vertical: "middle", horizontal: "left" };
    currentRow++;

    const statRows: [string, string | number][] = [
      ["Broj studenata sa poenima", hasData ? stats.count : "Nema podataka"],
      ["Ukupno poena", hasData ? stats.sum!.toFixed(2) : "-"],
      ["Prosečno poena", hasData ? stats.average!.toFixed(2) : "-"],
      ["Medijana", hasData ? stats.median!.toFixed(2) : "-"],
      ["Standardna devijacija", hasData ? stats.stdDev!.toFixed(2) : "-"],
      ["Minimum", hasData ? stats.min!.toFixed(2) : "-"],
      ["Maksimum", hasData ? stats.max!.toFixed(2) : "-"],
    ];

    if (col.maxPoints && hasData) {
      const avgPct = (stats.average! / col.maxPoints) * 100;
      statRows.push(["Prosečan procenat", `${avgPct.toFixed(2)}%`]);
    }
    if (stats.passRate !== null && hasData) {
      statRows.push(["Položilo (≥60%)", `${stats.passRate.toFixed(2)}%`]);
    }

    for (const [label, value] of statRows) {
      const lc = ws.getCell(currentRow, 1);
      lc.value = label;
      lc.font = { name: "Calibri", bold: true, size: 9 };
      lc.alignment = { vertical: "middle", horizontal: "left" };
      lc.border = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } };

      const vc = ws.getCell(currentRow, 2);
      vc.value = value;
      vc.font = { name: "Calibri", size: 9 };
      vc.alignment = { vertical: "middle", horizontal: "right" };
      vc.border = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } };
      currentRow++;
    }
    currentRow++;
  }

  ws.getColumn(1).width = 32;
  ws.getColumn(2).width = 20;
  for (let i = 3; i <= 6; i++) ws.getColumn(i).width = 12;
}
