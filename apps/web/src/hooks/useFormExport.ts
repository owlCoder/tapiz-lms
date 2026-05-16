// Helper hook for exporting form responses to PDF and Excel via external APIs.
import { FormResponsesData } from "../features/forms/models/FormResponsesData";

const PDF_API = import.meta.env.VITE_PDF_API_URL ?? "https://evident-pdf-api.vercel.app";
const EXCEL_API = import.meta.env.VITE_EXCEL_API_URL ?? "https://evident-excel-api.vercel.app";

interface FormExportPayload {
  formTitle: string;
  questions: FormResponsesData["questions"];
  responses: FormResponsesData["responses"];
}

async function callFormExportApi(
  url: string,
  data: FormExportPayload,
  filename: string
): Promise<void> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? `HTTP ${response.status}`);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(objectUrl);
}

export async function exportFormResponsesExcel(
  formTitle: string,
  data: FormResponsesData
): Promise<void> {
  const filename = `${formTitle.replace(/\s+/g, "_")}_odgovori.xlsx`;
  await callFormExportApi(
    `${EXCEL_API}/api/excel/forms`,
    {
      formTitle,
      questions: data.questions,
      responses: data.responses,
    },
    filename
  );
}

export async function exportFormResponsesPdf(
  formTitle: string,
  data: FormResponsesData
): Promise<void> {
  const filename = `${formTitle.replace(/\s+/g, "_")}_odgovori.pdf`;
  await callFormExportApi(
    `${PDF_API}/api/pdf/forms`,
    {
      formTitle,
      questions: data.questions,
      responses: data.responses,
    },
    filename
  );
}