import type ExcelJS from "exceljs";
import { BRAND } from "./brand";

/** Printed page footer on every sheet; it does not touch any cell. */
export function addPrintFooter(workbook: ExcelJS.Workbook): void {
  for (const sheet of workbook.worksheets) {
    sheet.headerFooter.oddFooter = `&L${BRAND.product} · ${BRAND.poweredBy} · ${BRAND.websiteLabel}&R&P / &N`;
  }
}
