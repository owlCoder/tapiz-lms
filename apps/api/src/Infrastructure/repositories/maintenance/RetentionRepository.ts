import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type {
  IRetentionRepository, RetentionCandidateCounts, RetentionPolicyDefaults,
} from "../../../Domain/repositories/maintenance/IRetentionRepository";
import { mysqlAffectedRows, mysqlRows } from "../shared/mysqlWrites";

const ACADEMIC_YEAR_RE = "^[0-9]{4}/[0-9]{4}$";

function sqlList(values: string[]) {
  return values.length ? sql.join(values.map((value) => sql`${value}`), sql`, `) : sql`NULL`;
}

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
      WHERE academic_year REGEXP ${ACADEMIC_YEAR_RE}
        AND academic_year < ${olderThan}
      ORDER BY academic_year
    `);
    return mysqlRows<{ academic_year: string }>(result).map((r) => String(r.academic_year));
  }

  async countPurgeCandidates(years: string[], defaults: RetentionPolicyDefaults): Promise<RetentionCandidateCounts> {
    const [attendances, notifications, activityLogs, auditLogs, storageAuditLogs, expiredDrafts, expiredOfficeHoursSlots, practiceQuizAttemptsToDelete, quizAttemptPayloadsToStrip, loginEvents, refreshTokens] = await Promise.all([
      years.length === 0
        ? Promise.resolve(0)
        : this.count(sql`
            SELECT COUNT(*) AS n FROM attendances a
            JOIN sessions se ON se.id = a.session_id
            JOIN subjects s  ON s.id = se.subject_id
            WHERE s.academic_year IN (${sqlList(years)})
          `),
      this.count(sql`
        SELECT COUNT(*) AS n FROM notifications n
        LEFT JOIN assistants asn ON asn.id = n.assistant_id
        LEFT JOIN universities un ON un.id = asn.universityId
        WHERE n.createdAt < DATE_SUB(NOW(), INTERVAL COALESCE(un.notification_retention_months, ${defaults.notifications}) MONTH)
      `),
      this.count(sql`
        SELECT COUNT(*) AS n FROM activity_logs al
        LEFT JOIN faculties fa ON fa.id = al.faculty_id
        LEFT JOIN universities ua ON ua.id = fa.university_id
        WHERE al.created_at < DATE_SUB(NOW(), INTERVAL COALESCE(ua.activity_log_retention_months, ${defaults.activityLogs}) MONTH)
      `),
      this.count(sql`
        SELECT COUNT(*) AS n FROM audit_logs adl
        LEFT JOIN faculties fd ON fd.id = adl.faculty_id
        LEFT JOIN universities ud ON ud.id = fd.university_id
        WHERE adl.created_at < DATE_SUB(NOW(), INTERVAL COALESCE(ud.audit_log_retention_months, ${defaults.auditLogs}) MONTH)
      `),
      this.count(sql`
        SELECT COUNT(*) AS n FROM storage_audit_log
        WHERE created_at < DATE_SUB(NOW(), INTERVAL ${defaults.auditLogs} MONTH)
      `),
      this.count(sql`SELECT COUNT(*) AS n FROM content_drafts WHERE expires_at < NOW()`),
      this.count(sql`
        SELECT COUNT(*) AS n FROM office_hours_slots ohs
        LEFT JOIN assistants aso ON aso.id = ohs.assistant_id
        LEFT JOIN universities uo ON uo.id = aso.universityId
        WHERE ohs.starts_at < DATE_SUB(NOW(), INTERVAL COALESCE(uo.office_hours_retention_months, ${defaults.officeHours}) MONTH)
      `),
      this.count(sql`
        SELECT COUNT(*) AS n
        FROM (
          SELECT qa.id,
                 ROW_NUMBER() OVER (
                   PARTITION BY qa.student_id, qa.quiz_id
                   ORDER BY qa.submittedAt DESC, qa.id DESC
                 ) AS attempt_rank
          FROM quiz_attempts qa
          JOIN quizzes qz ON qz.id = qa.quiz_id
          WHERE qz.isPractice IS TRUE
            AND qa.submittedAt IS NOT NULL
        ) practice_attempts
        WHERE practice_attempts.attempt_rank > ${defaults.practiceQuizAttemptsKeepCount}
      `),
      this.count(sql`
        SELECT COUNT(*) AS n FROM quiz_attempts qa
        LEFT JOIN quizzes qz ON qz.id = qa.quiz_id
        LEFT JOIN assistants qas ON qas.id = qz.assistant_id
        LEFT JOIN universities uq ON uq.id = qas.universityId
        WHERE qa.submittedAt IS NOT NULL
          AND qa.submittedAt < DATE_SUB(NOW(), INTERVAL COALESCE(uq.quiz_attempt_payload_retention_months, ${defaults.quizAttemptPayloads}) MONTH)
          AND (JSON_LENGTH(qa.draftAnswers) > 0 OR JSON_LENGTH(qa.questionOrder) > 0 OR JSON_LENGTH(qa.optionOrders) > 0)
      `),
      this.count(sql`
        SELECT COUNT(*) AS n FROM login_events
        WHERE created_at < DATE_SUB(NOW(), INTERVAL ${defaults.loginEvents} MONTH)
      `),
      this.count(sql`
        SELECT COUNT(*) AS n FROM refresh_tokens WHERE expires_at < NOW()
      `),
    ]);
    return { attendances, notifications, activityLogs, auditLogs, storageAuditLogs, expiredDrafts, expiredOfficeHoursSlots, practiceQuizAttemptsToDelete, quizAttemptPayloadsToStrip, loginEvents, refreshTokens };
  }

  async upsertAttendanceSummaries(years: string[]): Promise<number> {
    if (years.length === 0) return 0;
    return this.db.transaction(async (tx) => {
      // MySQL counts an updated row as two affected rows for ON DUPLICATE KEY UPDATE,
      // while PostgreSQL rowCount counted each upserted row once. Capture the source
      // cardinality in the same transaction so this service report retains that meaning.
      const candidates = await tx.execute(sql`
        SELECT COUNT(*) AS n FROM (
          SELECT a.student_id, se.subject_id, s.academic_year, s.id
          FROM attendances a
          JOIN sessions se ON se.id = a.session_id
          JOIN subjects s ON s.id = se.subject_id
          WHERE s.academic_year IN (${sqlList(years)})
          GROUP BY a.student_id, se.subject_id, s.academic_year, s.id
        ) AS summary_rows
      `);
      const upsertCount = Number(mysqlRows<{ n: number }>(candidates)[0]?.n ?? 0);
      const result = await tx.execute(sql`
      INSERT INTO attendance_summaries (student_id, subject_id, academic_year, attended_count, total_sessions, aggregated_at)
      SELECT
        a.student_id,
        se.subject_id,
        s.academic_year,
        COUNT(*) AS attended_count,
        (SELECT COUNT(*) FROM sessions sx WHERE sx.subject_id = s.id) AS total_sessions,
        NOW()
      FROM attendances a
      JOIN sessions se ON se.id = a.session_id
      JOIN subjects s  ON s.id = se.subject_id
      WHERE s.academic_year IN (${sqlList(years)})
      GROUP BY a.student_id, se.subject_id, s.academic_year, s.id
      ON DUPLICATE KEY UPDATE
        academic_year  = VALUES(academic_year),
        -- A retry may see only the unpurged tail of a previous run. Preserve the complete
        -- snapshot instead of replacing it with that smaller count.
        attended_count = GREATEST(attendance_summaries.attended_count, VALUES(attended_count)),
        total_sessions = GREATEST(attendance_summaries.total_sessions, VALUES(total_sessions)),
        aggregated_at  = NOW()
      `);
      mysqlAffectedRows(result); // Validate the native MySQL result header.
      return upsertCount;
    });
  }

  async deleteAttendancesBatch(years: string[], limit: number): Promise<number> {
    if (years.length === 0) return 0;
    const result = await this.db.execute(sql`
      DELETE FROM attendances WHERE id IN (
        SELECT doomed.id FROM (SELECT a.id FROM attendances a
        JOIN sessions se ON se.id = a.session_id
        JOIN subjects s  ON s.id = se.subject_id
        WHERE s.academic_year IN (${sqlList(years)})
        LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async deleteNotificationsBatch(defaultMonths: number, limit: number): Promise<number> {
    // notification_reads rows go with them via ON DELETE CASCADE.
    // Per-row cutoff = owning university's override (via assistant_id), falling back to
    // defaultMonths when the university has no override or the notification has no
    // resolvable owning assistant/university.
    const result = await this.db.execute(sql`
      DELETE FROM notifications WHERE id IN (
        SELECT doomed.id FROM (
        SELECT n.id FROM notifications n
        LEFT JOIN assistants asn ON asn.id = n.assistant_id
        LEFT JOIN universities un ON un.id = asn.universityId
        WHERE n.createdAt < DATE_SUB(NOW(), INTERVAL COALESCE(un.notification_retention_months, ${defaultMonths}) MONTH)
        LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async deleteActivityLogsBatch(defaultMonths: number, limit: number): Promise<number> {
    const result = await this.db.execute(sql`
      DELETE FROM activity_logs WHERE id IN (
        SELECT doomed.id FROM (
        SELECT al.id FROM activity_logs al
        LEFT JOIN faculties fa ON fa.id = al.faculty_id
        LEFT JOIN universities ua ON ua.id = fa.university_id
        WHERE al.created_at < DATE_SUB(NOW(), INTERVAL COALESCE(ua.activity_log_retention_months, ${defaultMonths}) MONTH)
        LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async deleteAuditLogsBatch(defaultMonths: number, limit: number): Promise<number> {
    // actorId is polymorphic across roles (student/assistant/faculty_manager/super_admin),
    // so scoping goes through facultyId (already populated on faculty-scoped actions) rather
    // than actorId — rows with no facultyId (e.g. super_admin university-level actions) fall
    // back to defaultMonths, same as any university with no override.
    const result = await this.db.execute(sql`
      DELETE FROM audit_logs WHERE id IN (
        SELECT doomed.id FROM (
        SELECT adl.id FROM audit_logs adl
        LEFT JOIN faculties fd ON fd.id = adl.faculty_id
        LEFT JOIN universities ud ON ud.id = fd.university_id
        WHERE adl.created_at < DATE_SUB(NOW(), INTERVAL COALESCE(ud.audit_log_retention_months, ${defaultMonths}) MONTH)
        LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async deleteStorageAuditLogsBatch(defaultMonths: number, limit: number): Promise<number> {
    const result = await this.db.execute(sql`
      DELETE FROM storage_audit_log WHERE id IN (
        SELECT doomed.id FROM (
        SELECT id FROM storage_audit_log
        WHERE created_at < DATE_SUB(NOW(), INTERVAL ${defaultMonths} MONTH)
        LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async deleteExpiredDraftsBatch(limit: number): Promise<number> {
    const result = await this.db.execute(sql`
      DELETE FROM content_drafts WHERE id IN (
        SELECT doomed.id FROM (SELECT id FROM content_drafts WHERE expires_at < NOW() LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async deleteExpiredOfficeHoursSlotsBatch(defaultMonths: number, limit: number): Promise<number> {
    // office_hours_bookings cascade with the slot.
    const result = await this.db.execute(sql`
      DELETE FROM office_hours_slots WHERE id IN (
        SELECT doomed.id FROM (
        SELECT ohs.id FROM office_hours_slots ohs
        LEFT JOIN assistants aso ON aso.id = ohs.assistant_id
        LEFT JOIN universities uo ON uo.id = aso.universityId
        WHERE ohs.starts_at < DATE_SUB(NOW(), INTERVAL COALESCE(uo.office_hours_retention_months, ${defaultMonths}) MONTH)
        LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async deletePracticeQuizAttemptsBatch(keepCount: number, limit: number): Promise<number> {
    // attempt_answers.attempt_id has an ON DELETE CASCADE FK in the bootstrap/schema, so deleting
    // the parent atomically removes the per-question answers as well. Rank only completed practice
    // attempts per student and quiz; active attempts never enter the ranked set.
    const result = await this.db.execute(sql`
      DELETE FROM quiz_attempts WHERE id IN (
        SELECT doomed.id FROM (
          SELECT practice_attempts.id
          FROM (
          SELECT qa.id,
                 ROW_NUMBER() OVER (
                   PARTITION BY qa.student_id, qa.quiz_id
                   ORDER BY qa.submittedAt DESC, qa.id DESC
                 ) AS attempt_rank
          FROM quiz_attempts qa
          JOIN quizzes qz ON qz.id = qa.quiz_id
          WHERE qz.isPractice IS TRUE
            AND qa.submittedAt IS NOT NULL
        ) practice_attempts
        WHERE practice_attempts.attempt_rank > ${keepCount}
          ORDER BY practice_attempts.id
          LIMIT ${limit}
        ) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async stripQuizAttemptPayloadsBatch(defaultMonths: number, limit: number): Promise<number> {
    // Only clears in-progress working state; score/maxScore and attempt_answers.selectedOptions
    // (still read by the results review UI) are never touched.
    const result = await this.db.execute(sql`
      UPDATE quiz_attempts SET draftAnswers = JSON_OBJECT(), questionOrder = JSON_ARRAY(), optionOrders = JSON_OBJECT()
      WHERE id IN (
        SELECT doomed.id FROM (
        SELECT qa.id FROM quiz_attempts qa
        LEFT JOIN quizzes qz ON qz.id = qa.quiz_id
        LEFT JOIN assistants qas ON qas.id = qz.assistant_id
        LEFT JOIN universities uq ON uq.id = qas.universityId
        WHERE qa.submittedAt IS NOT NULL
          AND qa.submittedAt < DATE_SUB(NOW(), INTERVAL COALESCE(uq.quiz_attempt_payload_retention_months, ${defaultMonths}) MONTH)
          AND (JSON_LENGTH(qa.draftAnswers) > 0 OR JSON_LENGTH(qa.questionOrder) > 0 OR JSON_LENGTH(qa.optionOrders) > 0)
        LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async deleteLoginEventsBatch(defaultMonths: number, limit: number): Promise<number> {
    // No per-university COALESCE here, unlike the tables above: login_events carries no faculty or
    // university, so there is no owning institution whose override could apply.
    const result = await this.db.execute(sql`
      DELETE FROM login_events WHERE id IN (
        SELECT doomed.id FROM (SELECT id FROM login_events
        WHERE created_at < DATE_SUB(NOW(), INTERVAL ${defaultMonths} MONTH)
        LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  async deleteExpiredRefreshTokensBatch(limit: number): Promise<number> {
    // Pruned by `expires_at` rather than by age: an unexpired token is a live credential no
    // matter how old it is, and deleting it would sign a user out mid-session. Revoked and
    // already-spent rows are kept until they expire too, because reuse detection needs to see
    // that a replayed token was spent rather than simply not finding it.
    const result = await this.db.execute(sql`
      DELETE FROM refresh_tokens WHERE id IN (
        SELECT doomed.id FROM (SELECT id FROM refresh_tokens WHERE expires_at < NOW() LIMIT ${limit}) AS doomed
      )
    `);
    return mysqlAffectedRows(result);
  }

  private async count(query: ReturnType<typeof sql>): Promise<number> {
    const result = await this.db.execute(query);
    return Number(mysqlRows<{ n: number }>(result)[0]?.n ?? 0);
  }
}
