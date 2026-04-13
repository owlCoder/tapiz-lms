import type { SessionRow, EnrolledRow } from "../dto/reports/ReportInternalDto";

export interface IReportQueryService {
  getSessionRows(subjectId: number): Promise<SessionRow[]>;
  getEnrolledRows(subjectId: number): Promise<EnrolledRow[]>;
}
