// API calls for weekly and monthly attendance report data.
import { ReportResponse } from "../../shared/models/ReportResponse";
import apiClient from "../../client/apiClient";

export const reportService = {
  getWeekly: () => apiClient.get<ReportResponse>("/reports/weekly"),
  getMonthly: () => apiClient.get<ReportResponse>("/reports/monthly"),
};
