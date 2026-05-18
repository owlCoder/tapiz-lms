import { Column } from "../../../shared/models/Column";

const EXCEL_API = () => import.meta.env.VITE_EXCEL_API_URL ?? "https://evident-excel-api.vercel.app";

export interface ExcelExportPayload {
  sheetName: string;
  subjectName: string;
  academicYear: string;
  columns: Pick<Column, "id" | "name" | "type" | "maxPoints" | "isHidden">[];
  rows: { studentName: string | null | undefined; indexNumber: string | null | undefined; computedCells: Record<number, string>; }[];
}

export const excelService = {
  exportScoreSheet: async (payload: ExcelExportPayload, fileName: string): Promise<void> => {
    const r = await fetch(`${EXCEL_API()}/api/excel/score-sheet`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  },
};
