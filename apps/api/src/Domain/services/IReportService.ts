import { Result } from "../../core/Result";
import { ReportData } from "../dto/reports/ReportDataDto";

export interface IReportService {
  buildReport(assistantId: number, periodDays: number): Promise<Result<ReportData[]>>;
}
