import type { SessionRow, EnrolledRow } from "@Domain/dto/reports/ReportInternalDto";

export interface IReportQueryRepository {
  getSessionRows(subjectId: number): Promise<SessionRow[]>;
  getEnrolledRows(subjectId: number): Promise<EnrolledRow[]>;
  getSessionRowsBatch(subjectIds: number[]): Promise<Map<number, SessionRow[]>>;
  getEnrolledRowsBatch(subjectIds: number[]): Promise<Map<number, EnrolledRow[]>>;
}
