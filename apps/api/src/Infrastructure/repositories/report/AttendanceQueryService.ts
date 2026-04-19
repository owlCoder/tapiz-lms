import type { DataSource } from "typeorm";
import type { IReportQueryRepository } from "../../../Domain/repositories/report/IReportQueryRepository";
import type { SessionRow, EnrolledRow } from "../../../Domain/dto/reports/ReportInternalDto";

/**
 * Raw-SQL query service for report aggregations.
 * Placed in Database layer (same DB, same DataSource) — not Infrastructure/external.
 * Uses raw queries intentionally for multi-table aggregation performance.
 */
export class AttendanceQueryService implements IReportQueryRepository {
  constructor(private readonly dataSource: DataSource) {}

  async getSessionRows(subjectId: number): Promise<SessionRow[]> {
    return this.dataSource.query<SessionRow[]>(
      `SELECT se.id                        AS "sessionId",
              se."sessionNumber",
              se."sessionType",
              se."createdAt"               AS "sessionCreatedAt",
              COUNT(a.id)::int             AS "attendanceCount"
       FROM sessions se
       LEFT JOIN attendances a ON a.session_id = se.id
       WHERE se.subject_id = $1
       GROUP BY se.id, se."sessionNumber", se."sessionType", se."createdAt"
       ORDER BY se."sessionNumber" ASC`,
      [subjectId],
    );
  }

  async getEnrolledRows(subjectId: number): Promise<EnrolledRow[]> {
    return this.dataSource.query<EnrolledRow[]>(
      `SELECT st.id                        AS "studentId",
              st."firstName",
              st."lastName",
              st."indexNumber",
              st."smer",
              st."enrollmentYear",
              COUNT(a.id)::int             AS "attended"
       FROM student_subjects ss
       JOIN students st ON st.id = ss.student_id
       LEFT JOIN attendances a
         ON  a.student_id = st.id
         AND a.session_id IN (SELECT id FROM sessions WHERE subject_id = $1)
       WHERE ss.subject_id = $1
       GROUP BY st.id, st."firstName", st."lastName",
                st."indexNumber", st."smer", st."enrollmentYear"
       ORDER BY COUNT(a.id) ASC`,
      [subjectId],
    );
  }
}
