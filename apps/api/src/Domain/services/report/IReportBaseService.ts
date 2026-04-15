import { Result } from "../../../core/Result";
import { ReportData } from "../../dto/reports/ReportDataDto";

export interface IReportBaseService {
  buildReport(assistantId: number, periodDays: number): Promise<Result<ReportData[]>>;
}
