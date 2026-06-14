import ExcelJS from "exceljs";
import type { QuestionDef, ResponseDef } from "../schemas/forms.schema";
import { buildResponsesSheet } from "./forms/responsesSheet";
import { buildSummarySheet } from "./forms/summarySheet";

export async function generateFormsExcel(
  formTitle: string | undefined,
  questions: QuestionDef[],
  responses: ResponseDef[],
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Tapiz";
  workbook.created = new Date();

  const title = formTitle ?? "Odgovori";
  const ws = workbook.addWorksheet("Odgovori", {
    views: [{ state: "frozen", ySplit: 2, xSplit: 2 }],
  });
  const ss = workbook.addWorksheet("Pregled");

  buildResponsesSheet(ws, title, questions, responses);
  buildSummarySheet(ss, title, questions, responses);

  return workbook.xlsx.writeBuffer();
}
