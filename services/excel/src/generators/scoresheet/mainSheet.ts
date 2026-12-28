import ExcelJS from "exceljs";
import { C, argb } from "../../core/colors";
import type { ColumnDef, RowDef } from "../../schemas/scoresheet.schema";
import type { ColStats } from "../../services/scoresheet.service";

const NUMERIC_VALUE = /^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/;
const TEXT_COLUMN_MIN_WIDTH = 18;
const TEXT_COLUMN_MAX_WIDTH = 42;

function getCellValue(row: RowDef, column: ColumnDef): unknown {
  const value = row.computedCells?.[column.id] ?? "";
  if (column.type === "text" || typeof value !== "string") return value;

  const trimmed = value.trim();
  return NUMERIC_VALUE.test(trimmed) ? Number(trimmed) : value;
}

function getTextColumnWidth(column: ColumnDef, rows: RowDef[]): number {
  const longestValue = rows.reduce((longest, row) => {
    const value = String(row.computedCells?.[column.id] ?? "");
    return Math.max(longest, ...value.split(/\r?\n/).map((line) => line.length));
  }, column.name.length);

  return Math.min(TEXT_COLUMN_MAX_WIDTH, Math.max(TEXT_COLUMN_MIN_WIDTH, longestValue + 2));
}

function getTextRowHeight(row: RowDef, visibleCols: ColumnDef[], columnWidths: number[]): number {
  const lines = visibleCols.reduce((maximum, column, index) => {
    if (column.type !== "text") return maximum;

    const width = Math.max(1, columnWidths[index]! - 2);
    const wrappedLines = String(row.computedCells?.[column.id] ?? "")
      .split(/\r?\n/)
      .reduce((total, line) => total + Math.max(1, Math.ceil(line.length / width)), 0);
    return Math.max(maximum, wrappedLines);
  }, 1);

  return Math.min(120, Math.max(18, lines * 15 + 3));
}

export function buildMainSheet(
  ws: ExcelJS.Worksheet,
  visibleCols: ColumnDef[],
  statistics: Record<string, ColStats>,
  rows: RowDef[],
  subjectName?: string,
  academicYear?: string,
): void {
  const columnWidths = visibleCols.map((column) => column.type === "text"
    ? getTextColumnWidth(column, rows)
    : Math.min(20, Math.max(10, (column.name?.length ?? 10) + 4)));

  const titleRow = ws.addRow([`${subjectName ?? "Tabela poena"} — ${academicYear ?? ""}`]);
  titleRow.height = 28;
  const titleCell = titleRow.getCell(1);
  titleCell.font = { name: "Calibri", bold: true, size: 14, color: { argb: argb(C.primary!) } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.mergeCells(1, 1, 1, visibleCols.length + 3);

  const headerData = ["#", "Student", "Indeks", ...visibleCols.map((c) => c.name)];
  const headerRow = ws.addRow(headerData);
  headerRow.height = 22;
  headerRow.eachCell((cell, colNumber) => {
    cell.font = { name: "Calibri", bold: true, size: 10, color: { argb: argb(C.gray700!) } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray50!) } };
    cell.alignment = { vertical: "middle", horizontal: colNumber <= 3 ? "left" : "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: argb(C.gray200!) } },
      bottom: { style: "medium", color: { argb: argb(C.primary!) } },
      left: { style: "thin", color: { argb: argb(C.gray200!) } },
      right: { style: "thin", color: { argb: argb(C.gray200!) } },
    };
  });

  const maxRow = ws.addRow(["", "", "Max →", ...visibleCols.map((c) => (c.maxPoints != null ? c.maxPoints : ""))]);
  maxRow.height = 16;
  maxRow.eachCell((cell, colNumber) => {
    cell.font = { name: "Calibri", italic: true, size: 8, color: { argb: argb(C.gray500!) } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
    cell.alignment = { vertical: "middle", horizontal: colNumber <= 3 ? "right" : "center" };
    cell.border = {
      bottom: { style: "thin", color: { argb: argb(C.gray200!) } },
      left: { style: "thin", color: { argb: argb(C.gray200!) } },
      right: { style: "thin", color: { argb: argb(C.gray200!) } },
    };
  });

  const avgRow = ws.addRow([
    "", "", "Prosek →",
    ...visibleCols.map((col) => {
      const s = statistics[col.id];
      return s?.average !== null && s?.average !== undefined ? s.average.toFixed(2) : "-";
    }),
  ]);
  avgRow.height = 16;
  avgRow.eachCell((cell, colNumber) => {
    if (colNumber > 3 && cell.value !== "-") {
      cell.font = { name: "Calibri", bold: true, size: 9, color: { argb: argb(C.primary!) } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    } else if (colNumber <= 3) {
      cell.font = { name: "Calibri", bold: true, size: 9, color: { argb: argb(C.gray500!) } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
      cell.alignment = { vertical: "middle", horizontal: "right" };
    } else {
      cell.font = { name: "Calibri", size: 9, color: { argb: argb(C.gray500!) } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    }
    cell.border = {
      bottom: { style: "thin", color: { argb: argb(C.gray200!) } },
      left: { style: "thin", color: { argb: argb(C.gray200!) } },
      right: { style: "thin", color: { argb: argb(C.gray200!) } },
    };
  });

  rows.forEach((row, idx) => {
    const isEven = idx % 2 === 0;
    const rowData = [
      idx + 1,
      row.studentName ?? "",
      row.indexNumber ?? "",
      ...visibleCols.map((column) => getCellValue(row, column)),
    ];

    const dataRow = ws.addRow(rowData);
    dataRow.height = getTextRowHeight(row, visibleCols, columnWidths);

    dataRow.eachCell((cell, colNumber) => {
      const column = colNumber > 3 ? visibleCols[colNumber - 4] : undefined;
      const isTextCell = column?.type === "text";
      cell.font = { name: "Calibri", size: 10 };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: isEven ? argb(C.white!) : argb(C.gray50!) } };
      cell.alignment = {
        vertical: isTextCell ? "top" : "middle",
        horizontal: colNumber <= 2 || isTextCell ? "left" : "center",
        wrapText: isTextCell,
      };
      cell.border = {
        top: { style: "hair", color: { argb: argb(C.gray200!) } },
        bottom: { style: "hair", color: { argb: argb(C.gray200!) } },
        left: { style: "thin", color: { argb: argb(C.gray200!) } },
        right: { style: "thin", color: { argb: argb(C.gray200!) } },
      };

      if (colNumber > 3 && typeof cell.value === "number") {
        const colDef = column;
        if (colDef?.type === "formula") {
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: argb(C.primary!) } };
        }
        const maxPts = colDef?.maxPoints;
        if (maxPts && maxPts > 0) {
          const pct = (cell.value / maxPts) * 100;
          if (pct >= 80) cell.font = { ...cell.font, color: { argb: argb(C.emerald!) } };
          else if (pct >= 60) cell.font = { ...cell.font, color: { argb: argb(C.amber!) } };
          else if (pct < 60 && cell.value > 0) cell.font = { ...cell.font, color: { argb: argb(C.red!) } };
        }
      }
    });
  });

  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 28;
  ws.getColumn(3).width = 18;
  columnWidths.forEach((width, index) => {
    ws.getColumn(index + 4).width = width;
  });
}
