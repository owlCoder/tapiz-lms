// API calls for weekly and monthly attendance report data.
import { ReportResponse } from "../models/reports/ReportResponse";
import apiClient from "./apiClient";

export const reportService = {
  getWeekly: () => apiClient.get<ReportResponse>("/reports/weekly"),
  getMonthly: () => apiClient.get<ReportResponse>("/reports/monthly"),
};
