import { getTapizSdkConfig } from "../../config/sdkConfig";
import { TapizApiError } from "../../errors/TapizApiError";

const EXCEL_API = () => getTapizSdkConfig().baseUrls.excelApi;

export interface ExamRegistrationsExportPayload {
  termName: string;
  subjectName: string;
  examAt: string;
  registrations: {
    lastName: string;
    firstName: string;
    indexNumber: number;
    enrollmentYear: number;
    smer: string;
    registeredAt: string;
    assignedSlotAt?: string | null;
    seatNumber?: number | null;
  }[];
}

export const examExcelService = {
  exportExamRegistrations: async (payload: ExamRegistrationsExportPayload, fileName: string): Promise<void> => {
    const response = await fetch(`${EXCEL_API()}/api/excel/exam-registrations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
