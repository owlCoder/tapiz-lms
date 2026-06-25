// API calls for weekly and monthly attendance report data.
import type { AxiosResponse } from "axios";
import { ReportResponse } from "../../shared/models/ReportResponse";
import { reportsApi } from "../../client/generatedApi";

export const reportService = {
  // `studentsAtRisk` entries never actually carry subjectName/subjectCode/threshold at runtime
  // (see apps/api ReportBaseService) despite the legacy AtRiskStudent type claiming them; the
  // generated response type matches the real wire shape, so the cast goes through `unknown`.
  getWeekly: () => reportsApi.reportWeekly() as unknown as Promise<AxiosResponse<ReportResponse>>,
  getMonthly: () => reportsApi.reportMonthly() as unknown as Promise<AxiosResponse<ReportResponse>>,
};
