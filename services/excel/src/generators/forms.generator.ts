import ExcelJS from "exceljs";
import type { QuestionDef, ResponseDef } from "../schemas/forms.schema";
import { buildResponsesSheet } from "./forms/responsesSheet";
import { buildSummarySheet } from "./forms/summarySheet";
import { BRAND } from "@stative/service-kit/brand";
import { addPrintFooter } from "../core/printFooter";

export async function generateFormsExcel(
  formTitle: string | undefined,
  questions: QuestionDef[],
  responses: ResponseDef[],
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = BRAND.product;
  workbook.company = BRAND.company;
  workbook.created = new Date();

  const title = formTitle ?? "Odgovori";
  const ws = workbook.addWorksheet("Odgovori", {
    views: [{ state: "frozen", ySplit: 2, xSplit: 2 }],
  });
  const ss = workbook.addWorksheet("Pregled");

  buildResponsesSheet(ws, title, questions, responses);
  buildSummarySheet(ss, title, questions, responses);

  addPrintFooter(workbook);
  return workbook.xlsx.writeBuffer();
}
