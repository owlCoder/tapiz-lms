// Helper hook for exporting form responses to PDF and Excel via external APIs.
import { FormResponsesData } from "../models/FormResponsesData";
import { env } from "../../../lib/env";
import { fetchAndDownloadExport } from "../../../lib/exportApi";

const PDF_API = env.pdfApiUrl;
const EXCEL_API = env.excelApiUrl;

interface FormExportPayload {
  formTitle: string;
  questions: FormResponsesData["questions"];
  responses: FormResponsesData["responses"];
}

function toPayload(formTitle: string, data: FormResponsesData): FormExportPayload {
  return { formTitle, questions: data.questions, responses: data.responses };
}

export async function exportFormResponsesExcel(
  formTitle: string,
  data: FormResponsesData
): Promise<void> {
  const filename = `${formTitle.replace(/\s+/g, "_")}_odgovori.xlsx`;
  await fetchAndDownloadExport(`${EXCEL_API}/api/excel/forms`, toPayload(formTitle, data), filename);
}

export async function exportFormResponsesPdf(
  formTitle: string,
  data: FormResponsesData
): Promise<void> {
  const filename = `${formTitle.replace(/\s+/g, "_")}_odgovori.pdf`;
  await fetchAndDownloadExport(`${PDF_API}/api/pdf/forms`, toPayload(formTitle, data), filename);
}