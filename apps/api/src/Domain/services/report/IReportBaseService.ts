import { Result } from "../../../shared/result";
import { ReportData } from "../../dto/reports/ReportDataDto";

export interface IReportBaseService {
  buildReport(assistantId: number, periodDays: number): Promise<Result<ReportData[]>>;
}
