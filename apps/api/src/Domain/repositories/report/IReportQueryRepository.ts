import type { SessionRow, EnrolledRow } from "../../dto/reports/ReportInternalDto";

export interface IReportQueryRepository {
  getSessionRows(subjectId: number): Promise<SessionRow[]>;
  getEnrolledRows(subjectId: number): Promise<EnrolledRow[]>;
}
