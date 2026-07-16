import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type { IRetentionRepository, RetentionCandidateCounts } from "../../../Domain/repositories/maintenance/IRetentionRepository";

const ACADEMIC_YEAR_RE = "^[0-9]{4}/[0-9]{4}$";

/**
 * Raw-SQL implementation of the retention job's persistence. Deletes are always
 * bounded (`LIMIT` subselect on the primary key) so each statement stays well
 * under the pool's 8s statement timeout regardless of table size.
 */
export class RetentionRepository implements IRetentionRepository {
  constructor(private readonly db: Db) {}

  async listPurgeableAcademicYears(olderThan: string): Promise<string[]> {
    // YYYY/YYYY sorts lexicographically = chronologically, so `<` is safe and
    // future-dated typos ("2033/2034") are never swept in by a NOT IN list.
    const result = await this.db.execute(sql`
      SELECT DISTINCT academic_year FROM subjects
      WHERE academic_year ~ ${ACADEMIC_YEAR_RE}
        AND academic_year < ${olderThan}
      ORDER BY academic_year
    `);
    return result.rows.map((r) => String((r as { academic_year: string }).academic_year));
  }

  async countPurgeCandidates(
    years: string[],
    cutoffs: { notifications: Date; activityLogs: Date; auditLogs: Date },
  ): Promise<RetentionCandidateCounts> {
    const [attendances, notifications, activityLogs, auditLogs, expiredDrafts] = await Promise.all([
      years.length === 0
        ? Promise.resolve(0)
        : this.count(sql`
            SELECT COUNT(*)::int AS n FROM attendances a
            JOIN sessions se ON se.id = a.session_id
            JOIN subjects s  ON s.id = se.subject_id
            WHERE s.academic_year = ANY(${years})
          `),
      this.count(sql`SELECT COUNT(*)::int AS n FROM notifications WHERE "createdAt" < ${cutoffs.notifications}`),
      this.count(sql`SELECT COUNT(*)::int AS n FROM activity_logs WHERE created_at < ${cutoffs.activityLogs}`),
      this.count(sql`SELECT COUNT(*)::int AS n FROM audit_logs WHERE created_at < ${cutoffs.auditLogs}`),
      this.count(sql`SELECT COUNT(*)::int AS n FROM content_drafts WHERE expires_at < NOW()`),
    ]);
    return { attendances, notifications, activityLogs, auditLogs, expiredDrafts };
  }

  async upsertAttendanceSummaries(years: string[]): Promise<number> {
    if (years.length === 0) return 0;
    const result = await this.db.execute(sql`
      INSERT INTO attendance_summaries (student_id, subject_id, academic_year, attended_count, total_sessions, aggregated_at)
      SELECT
        a.student_id,
        se.subject_id,
        s.academic_year,
        COUNT(*)::int AS attended_count,
        (SELECT COUNT(*)::int FROM sessions sx WHERE sx.subject_id = s.id) AS total_sessions,
        NOW()
      FROM attendances a
      JOIN sessions se ON se.id = a.session_id
      JOIN subjects s  ON s.id = se.subject_id
      WHERE s.academic_year = ANY(${years})
      GROUP BY a.student_id, se.subject_id, s.academic_year, s.id
      ON CONFLICT (student_id, subject_id) DO UPDATE SET
        academic_year  = EXCLUDED.academic_year,
        attended_count = EXCLUDED.attended_count,
        total_sessions = EXCLUDED.total_sessions,
        aggregated_at  = NOW()
    `);
    return result.rowCount ?? 0;
  }

  async deleteAttendancesBatch(years: string[], limit: number): Promise<number> {
    if (years.length === 0) return 0;
    const result = await this.db.execute(sql`
      DELETE FROM attendances WHERE id IN (
        SELECT a.id FROM attendances a
        JOIN sessions se ON se.id = a.session_id
        JOIN subjects s  ON s.id = se.subject_id
        WHERE s.academic_year = ANY(${years})
        LIMIT ${limit}
      )
    `);
    return result.rowCount ?? 0;
  }

  async deleteNotificationsBatch(cutoff: Date, limit: number): Promise<number> {
    // notification_reads rows go with them via ON DELETE CASCADE.
    const result = await this.db.execute(sql`
      DELETE FROM notifications WHERE id IN (
        SELECT id FROM notifications WHERE "createdAt" < ${cutoff} LIMIT ${limit}
      )
    `);
    return result.rowCount ?? 0;
  }

  async deleteActivityLogsBatch(cutoff: Date, limit: number): Promise<number> {
    const result = await this.db.execute(sql`
      DELETE FROM activity_logs WHERE id IN (
        SELECT id FROM activity_logs WHERE created_at < ${cutoff} LIMIT ${limit}
      )
    `);
    return result.rowCount ?? 0;
  }

  async deleteAuditLogsBatch(cutoff: Date, limit: number): Promise<number> {
    const result = await this.db.execute(sql`
      DELETE FROM audit_logs WHERE id IN (
        SELECT id FROM audit_logs WHERE created_at < ${cutoff} LIMIT ${limit}
      )
    `);
    return result.rowCount ?? 0;
  }

  async deleteExpiredDraftsBatch(limit: number): Promise<number> {
    const result = await this.db.execute(sql`
      DELETE FROM content_drafts WHERE id IN (
        SELECT id FROM content_drafts WHERE expires_at < NOW() LIMIT ${limit}
      )
    `);
    return result.rowCount ?? 0;
  }

  private async count(query: ReturnType<typeof sql>): Promise<number> {
    const result = await this.db.execute(query);
    return Number((result.rows[0] as { n: number } | undefined)?.n ?? 0);
  }
}
