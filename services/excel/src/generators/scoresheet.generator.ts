import ExcelJS from "exceljs";
import type { ColumnDef, RowDef } from "../schemas/scoresheet.schema";
import type { ColStats } from "../services/scoresheet.service";
import { buildDashboardSheet } from "./scoresheet/dashboardSheet";
import { buildMainSheet } from "./scoresheet/mainSheet";
import { buildStatisticsSheet } from "./scoresheet/statisticsSheet";
import { BRAND } from "@stative/service-kit/brand";
import { addPrintFooter } from "../core/printFooter";

export async function generateScoresheetExcel(
  sheetName: string | undefined,
  subjectName: string | undefined,
  academicYear: string | undefined,
  visibleCols: ColumnDef[],
  statistics: Record<string, ColStats>,
  rows: RowDef[],
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = BRAND.product;
  workbook.company = BRAND.company;
  workbook.created = new Date();

  const mainWs = workbook.addWorksheet(sheetName ?? "Tabela poena", {
    views: [{ state: "frozen", ySplit: 4, xSplit: 3 }],
  });
  const statsWs = workbook.addWorksheet("Statistike", {
    views: [{ state: "frozen", ySplit: 1, xSplit: 1 }],
  });
  const dashWs = workbook.addWorksheet("Pregled", {
    views: [{ state: "frozen", ySplit: 1, xSplit: 1 }],
  });

  buildMainSheet(mainWs, visibleCols, statistics, rows, subjectName, academicYear);
  buildStatisticsSheet(statsWs, visibleCols, statistics, rows, subjectName, academicYear);
  buildDashboardSheet(dashWs, visibleCols, statistics, rows, subjectName, academicYear);

  addPrintFooter(workbook);
  return workbook.xlsx.writeBuffer();
}
