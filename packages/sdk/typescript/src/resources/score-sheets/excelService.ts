import { ensureFreshToken } from "../../client/apiClient";
import { getTapizSdkConfig } from "../../config/sdkConfig";
import { TapizApiError } from "../../errors/TapizApiError";
import type { Column } from "../../shared/models/Column";

const EXCEL_API = () => getTapizSdkConfig().baseUrls.excelApi;

export interface ExcelExportPayload {
  sheetName: string;
  subjectName: string;
  academicYear: string;
  columns: Pick<Column, "id" | "name" | "type" | "maxPoints" | "isHidden">[];
  rows: { studentName: string | null | undefined; indexNumber: string | null | undefined; computedCells: Record<number, string>; }[];
}

export const excelService = {
  exportScoreSheet: async (payload: ExcelExportPayload, fileName: string): Promise<void> => {
    // The export service accepts only the signed-in user's own access token.
    const token = await ensureFreshToken();
    const response = await fetch(`${EXCEL_API()}/api/excel/score-sheet`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new TapizApiError({
        message: `Tapiz Excel export failed with status ${response.status}`,
        status: response.status,
      });
    }

    await getTapizSdkConfig().downloads.downloadBlob(await response.blob(), fileName);
  },
};
