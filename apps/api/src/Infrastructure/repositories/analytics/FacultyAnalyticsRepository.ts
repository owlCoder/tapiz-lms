import { eq, and, count, gte, lte, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { subjects, quizzes, posts, sessions, assistants, students } from "../../db/schema";
import { type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type {
  AssistantWorkloadKpi,
  AtRiskStudentKpi,
  DepartmentComparisonRow,
  FacultyHealthScore,
  FacultyKpiSummary,
  SubjectActivityKpi,
} from "../../../Domain/dto/analytics/FacultyAnalyticsDto";
import type { IFacultyAnalyticsRepository } from "../../../Domain/repositories/analytics/IFacultyAnalyticsRepository";
import { computeHealthScore, toNumberSafe } from "./healthScoreCalculator";
import { repoTry } from "../repoTry";
import { mysqlRows } from "../shared/mysqlWrites";

export class FacultyAnalyticsRepository implements IFacultyAnalyticsRepository {
  constructor(private readonly db: Db) {}

  getKpiSummary(facultyId: number, sinceDate: Date): Promise<Result<FacultyKpiSummary>> {
    return repoTry("FacultyAnalyticsRepository.getKpiSummary", MessageCode.INTERNAL_ERROR, async () => {
      // 1. Get subjects for this faculty via assistant → facultyId join
      const subjectRows = await this.db
        .select({ id: subjects.id, name: subjects.name })
        .from(subjects)
        .innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(eq(assistants.facultyId, facultyId));

      // Accounts exist before subjects do, so the head counts are taken either way.
      const [assistantCountRow, studentCountRow] = await Promise.all([
        this.db
          .select({ cnt: count() })
          .from(assistants)
          .where(and(eq(assistants.facultyId, facultyId), eq(assistants.isActive, true))),
        this.db
          .select({ cnt: count() })
          .from(students)
          .where(and(eq(students.facultyId, facultyId), eq(students.isActive, true))),
      ]);
      const totalActiveAssistants = Number(assistantCountRow[0]?.cnt ?? 0);
      const totalActiveStudents = Number(studentCountRow[0]?.cnt ?? 0);

      if (subjectRows.length === 0) {
        return { subjectActivity: [], atRiskStudents: [], totalActiveAssistants, totalActiveStudents };
      }

      const subjectIds = subjectRows.map(s => s.id);

      // Inline a parameterized ID list for the aggregate queries below.
      const subjectIdsSql = sql.join(subjectIds.map(id => sql`${id}`), sql`, `);

      const now = new Date();

      // 2. Count active quizzes per subject (opensAt <= now <= closesAt)
      const quizCounts = await this.db
        .select({ subject_id: quizzes.subject_id, cnt: count() })
        .from(quizzes)
        .where(and(
          sql`${quizzes.subject_id} IN (${subjectIdsSql})`,
          lte(quizzes.opensAt, now),
          gte(quizzes.closesAt, now),
        ))
        .groupBy(quizzes.subject_id);

      // 3. Count published posts per subject since sinceDate
      const postCounts = await this.db
        .select({ subject_id: posts.subject_id, cnt: count() })
        .from(posts)
        .where(and(
          sql`${posts.subject_id} IN (${subjectIdsSql})`,
          gte(posts.createdAt, sinceDate),
          eq(posts.isPublished, true),
        ))
        .groupBy(posts.subject_id);

      // 4. Count sessions per subject since sinceDate
      const sessionCounts = await this.db
        .select({ subject_id: sessions.subject_id, cnt: sql<number>`count(distinct ${sessions.sessionType}, ${sessions.sessionNumber})`.mapWith(Number) })
        .from(sessions)
        .where(and(
          sql`${sessions.subject_id} IN (${subjectIdsSql})`,
          sql`COALESCE(${sessions.lastOpenedAt}, ${sessions.createdAt}) >= ${sinceDate}`,
        ))
        .groupBy(sessions.subject_id);

      // 5. Attendance rate per subject over the period: attended / (enrolled × sessions held).
      const attendanceRows = await this.db.execute(sql`
        SELECT sub.id AS subjectId,
               COALESCE(ss.enrolled, 0) AS enrolled,
               COALESCE(se.session_count, 0) AS sessionCount,
               COALESCE(se.attended, 0) AS attended
        FROM subjects sub
        LEFT JOIN (
          SELECT subject_id, COUNT(*) AS enrolled
          FROM student_subjects
          WHERE subject_id IN (${subjectIdsSql})
          GROUP BY subject_id
        ) ss ON ss.subject_id = sub.id
        LEFT JOIN (
          SELECT s.subject_id, COUNT(DISTINCT s.sessionType, s.sessionNumber) AS session_count,
                 COUNT(DISTINCT a.student_id, s.sessionType, s.sessionNumber) AS attended
          FROM sessions s
          LEFT JOIN attendances a ON a.session_id = s.id
          WHERE s.subject_id IN (${subjectIdsSql}) AND COALESCE(s.lastOpenedAt, s.createdAt) >= ${sinceDate}
          GROUP BY s.subject_id
        ) se ON se.subject_id = sub.id
        WHERE sub.id IN (${subjectIdsSql})
      `);

      // 6. At-risk enrollments, by the rule the assistant attendance report uses: at most one more
      //    absence allowed before the subject's threshold (absences counted over all its sessions).
      const atRiskRows = await this.db.execute(sql`
        WITH totals AS (
          SELECT subject_id, COUNT(DISTINCT sessionType, sessionNumber) AS total_sessions
          FROM sessions
          WHERE subject_id IN (${subjectIdsSql})
          GROUP BY subject_id
        ), present AS (
          SELECT se.subject_id, a.student_id, COUNT(DISTINCT se.sessionType, se.sessionNumber) AS attended
          FROM attendances a
          JOIN sessions se ON se.id = a.session_id
          WHERE se.subject_id IN (${subjectIdsSql})
          GROUP BY se.subject_id, a.student_id
        )
        SELECT st.id AS studentId,
               st.firstName, st.lastName,
               sub.id AS subjectId, sub.name AS subjectName,
               GREATEST(t.total_sessions - GREATEST(COALESCE(p.attended, 0), COALESCE(summary.attended_count, 0)), 0) AS absences,
               t.total_sessions AS totalSessions
        FROM student_subjects ss
        JOIN subjects sub ON sub.id = ss.subject_id
        JOIN totals t     ON t.subject_id = ss.subject_id
        JOIN students st  ON st.id = ss.student_id AND st.isActive = true
        LEFT JOIN present p ON p.subject_id = ss.subject_id AND p.student_id = ss.student_id
        LEFT JOIN attendance_summaries summary
          ON summary.subject_id = ss.subject_id AND summary.student_id = ss.student_id
        WHERE ss.subject_id IN (${subjectIdsSql})
          AND sub.absenceThreshold - GREATEST(t.total_sessions - GREATEST(COALESCE(p.attended, 0), COALESCE(summary.attended_count, 0)), 0) <= 1
        ORDER BY absences DESC, st.lastName, st.firstName
      `);

      const attendanceMap = new Map(
        mysqlRows<Record<string, unknown>>(attendanceRows).map((r) => {
          const enrolled = toNumberSafe(r.enrolled);
          const held = toNumberSafe(r.sessionCount);
          const possible = enrolled * held;
          // No sessions or no enrollments means there is nothing to measure, not a 0% rate.
          const rate = possible > 0 ? Math.min(100, Math.round((toNumberSafe(r.attended) / possible) * 1000) / 10) : null;
          return [toNumberSafe(r.subjectId), rate] as const;
        }),
      );
      const atRiskStudents: AtRiskStudentKpi[] = mysqlRows<Record<string, unknown>>(atRiskRows).map((r) => ({
        studentId:     toNumberSafe(r.studentId),
        studentName:   `${String(r.firstName ?? "")} ${String(r.lastName ?? "")}`.trim(),
        subjectId:     toNumberSafe(r.subjectId),
        subjectName:   String(r.subjectName ?? ""),
        absences:      toNumberSafe(r.absences),
        totalSessions: toNumberSafe(r.totalSessions),
      }));

      const quizMap    = new Map(quizCounts.map(q    => [q.subject_id, q.cnt]));
      const postMap    = new Map(postCounts.map(p    => [p.subject_id, p.cnt]));
      const sessionMap = new Map(sessionCounts.map(s => [s.subject_id, s.cnt]));

      const subjectActivity: SubjectActivityKpi[] = subjectRows.map(s => ({
        subjectId:        s.id,
        subjectName:      s.name,
        activeQuizCount:  Number(quizMap.get(s.id) ?? 0),
        postCount:        Number(postMap.get(s.id) ?? 0),
        sessionCount:     Number(sessionMap.get(s.id) ?? 0),
        avgAttendanceRate: attendanceMap.get(s.id) ?? null,
      }));

      return { subjectActivity, atRiskStudents, totalActiveAssistants, totalActiveStudents };
    });
  }

  /**
   * Deterministic weighted "Institution Health Score" for a faculty manager's faculty — a single
   * 0-100 number + green/yellow/red band, composed from 4 sub-scores. Runs 5 read-only queries
   * (attendance, grades, assistant login recency, activity-log volume, license utilization) and
   * hands the raw rows to `computeHealthScore` (`healthScoreCalculator.ts`) for the actual scoring
   * — see that function's doc comment for the weighting/banding rationale.
   */
  getHealthScore(facultyId: number, sinceDate: Date): Promise<Result<FacultyHealthScore>> {
    return repoTry("FacultyAnalyticsRepository.getHealthScore", MessageCode.INTERNAL_ERROR, async () => {
      const [attendanceRow, gradesRow, assistantActivityRow, logCountRow, licenseRow] = await Promise.all([
        // Attendance: faculty-wide attended / (enrolled * sessions), sessions created since sinceDate.
        this.db.execute(sql`
          SELECT
            COALESCE(SUM(sess.att_count), 0) AS attended,
            COALESCE(SUM(ss.enrolled_count * sess.session_count), 0) AS possible
          FROM subjects sub
          JOIN assistants a ON a.id = sub.assistant_id
          LEFT JOIN (
            SELECT subject_id, COUNT(*) AS enrolled_count
            FROM student_subjects
            GROUP BY subject_id
          ) ss ON ss.subject_id = sub.id
          LEFT JOIN (
            SELECT s.subject_id,
                   COUNT(DISTINCT s.id) AS session_count,
                   COUNT(att.id)        AS att_count
            FROM sessions s
            LEFT JOIN attendances att ON att.session_id = s.id
            WHERE s.createdAt >= ${sinceDate}
            GROUP BY s.subject_id
          ) sess ON sess.subject_id = sub.id
        WHERE a.facultyId = ${facultyId}
        `),
        // Grades: pass-rate across numeric/formula score-column cells for the faculty's score sheets.
        this.db.execute(sql`
          SELECT
            SUM(CASE WHEN sc.value REGEXP '^-?[0-9]+(\\.[0-9]+)?$'
                AND CAST(sc.value AS DECIMAL(18,6)) >= COALESCE(col.passThreshold, col.maxPoints * 0.51, 0)
              THEN 1 ELSE 0 END) AS passed,
            SUM(CASE WHEN sc.value REGEXP '^-?[0-9]+(\\.[0-9]+)?$' THEN 1 ELSE 0 END) AS graded
          FROM score_sheets sh
          JOIN subjects sub ON sub.id = sh.subject_id
          JOIN assistants a ON a.id = sub.assistant_id
          JOIN score_columns col ON col.sheet_id = sh.id AND col.type IN ('number', 'formula')
          JOIN score_rows sr ON sr.sheet_id = sh.id
          JOIN score_cells sc ON sc.row_id = sr.id AND sc.column_id = col.id
          WHERE a.facultyId = ${facultyId}
        `),
        // Activity (a): active assistants vs. those who logged in within the last 14 days.
        this.db.execute(sql`
          SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN lastLoginAt >= ${new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)} THEN 1 ELSE 0 END) AS recent
          FROM assistants
          WHERE facultyId = ${facultyId} AND isActive = TRUE
        `),
        // Activity (b): content-activity log volume in the window (join through assistants, same as
        // ActivityLogRepository.getByFaculty — activity_logs.faculty_id is never populated at write time).
        // activity_logs uses plain snake_case DB columns (assistant_id/created_at), unlike assistants/
        // subjects/sessions which have explicit camelCase DB column names — no quoting needed here.
        this.db.execute(sql`
          SELECT COUNT(*) AS cnt
          FROM activity_logs al
          JOIN assistants a ON a.id = al.assistant_id
          WHERE a.facultyId = ${facultyId} AND al.created_at >= ${sinceDate}
        `),
        // License utilization: subjects created vs. the faculty's active license seat limit.
        // licenses uses plain snake_case DB columns (bound_type/bound_id/activated_at/max_subjects) —
        // no quoting needed, unlike assistants/subjects/sessions.
        this.db.execute(sql`
          SELECT
            (SELECT COUNT(*) FROM subjects sub JOIN assistants a ON a.id = sub.assistant_id
              WHERE a.facultyId = ${facultyId}) AS subjects_used,
            (SELECT max_subjects FROM licenses
              WHERE bound_type = 'faculty' AND bound_id = ${facultyId} AND status = 'active'
              ORDER BY (activated_at IS NULL) ASC, activated_at DESC LIMIT 1) AS max_subjects
        `),
      ]);

      return computeHealthScore({
        attendance: mysqlRows<{ attended?: number; possible?: number }>(attendanceRow)[0],
        grades: mysqlRows<{ passed?: number; graded?: number }>(gradesRow)[0],
        assistantActivity: mysqlRows<{ total?: number; recent?: number }>(assistantActivityRow)[0],
        logCount: mysqlRows<{ cnt?: number }>(logCountRow)[0],
        license: mysqlRows<{ subjects_used?: number; max_subjects?: number | null }>(licenseRow)[0],
        sinceDate,
      });
    });
  }

  /**
   * Per-assistant workload for a faculty manager's staff-directory view: how many subjects each
   * active assistant covers (as owner via `subjects.assistant_id` OR as co-assistant via
   * `subject_assistants`, deduplicated), how many sessions were created across those subjects
   * since `sinceDate`, and how many distinct students are enrolled across them.
   */
  getAssistantWorkload(facultyId: number, sinceDate: Date): Promise<Result<AssistantWorkloadKpi[]>> {
    return repoTry("FacultyAnalyticsRepository.getAssistantWorkload", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.execute(sql`
        WITH assistant_subjects AS (
          SELECT sub.assistant_id AS assistant_id, sub.id AS subject_id
          FROM subjects sub
          JOIN assistants a ON a.id = sub.assistant_id
          WHERE a.facultyId = ${facultyId} AND a.isActive = TRUE
          UNION
          SELECT sa.assistant_id, sa.subject_id
          FROM subject_assistants sa
          JOIN assistants a ON a.id = sa.assistant_id
          WHERE a.facultyId = ${facultyId} AND a.isActive = TRUE
        )
        SELECT
          a.id AS assistant_id,
          a.firstName AS first_name,
          a.lastName AS last_name,
          COUNT(DISTINCT asub.subject_id) AS subject_count,
          COUNT(DISTINCT CASE WHEN s.createdAt >= ${sinceDate} THEN s.id END) AS session_count,
          COUNT(DISTINCT ss.student_id) AS student_count
        FROM assistants a
        LEFT JOIN assistant_subjects asub ON asub.assistant_id = a.id
        LEFT JOIN sessions s ON s.subject_id = asub.subject_id
        LEFT JOIN student_subjects ss ON ss.subject_id = asub.subject_id
        WHERE a.facultyId = ${facultyId} AND a.isActive = TRUE
        GROUP BY a.id, a.firstName, a.lastName
        ORDER BY subject_count DESC, a.lastName ASC
      `);

      const workload: AssistantWorkloadKpi[] = mysqlRows<Record<string, unknown>>(rows).map((row) => ({
        assistantId: toNumberSafe(row.assistant_id),
        firstName: String(row.first_name ?? ""),
        lastName: String(row.last_name ?? ""),
        subjectCount: toNumberSafe(row.subject_count),
        sessionCount: toNumberSafe(row.session_count),
        studentCount: toNumberSafe(row.student_count),
      }));
      return workload;
    });
  }

  /**
   * Cross-department comparison: for every department in the faculty (plus a synthetic
   * "unassigned" bucket for `departmentId IS NULL`), breaks down subject/assistant/student
   * counts, average attendance rate, and average grade pass-rate — the same KPIs
   * `getKpiSummary`/`getHealthScore` compute at faculty level, grouped by department instead.
   * A subject's department comes from `subjects.department_id` directly (not via its assistant) —
   * a subject and its assistant can belong to different departments.
   */
  getDepartmentComparison(facultyId: number, sinceDate: Date): Promise<Result<DepartmentComparisonRow[]>> {
    return repoTry("FacultyAnalyticsRepository.getDepartmentComparison", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.execute(sql`
        WITH faculty_departments AS (
          SELECT id, name FROM departments WHERE faculty_id = ${facultyId}
        ),
        faculty_subjects AS (
          SELECT sub.id, sub.department_id
          FROM subjects sub
          JOIN assistants a ON a.id = sub.assistant_id
          WHERE a.facultyId = ${facultyId}
        ),
        subject_counts AS (
          SELECT department_id, COUNT(*) AS cnt FROM faculty_subjects GROUP BY department_id
        ),
        assistant_counts AS (
          SELECT departmentId AS department_id, COUNT(*) AS cnt
          FROM assistants
          WHERE facultyId = ${facultyId} AND isActive = TRUE
          GROUP BY departmentId
        ),
        student_counts AS (
          SELECT fs.department_id, COUNT(DISTINCT ss.student_id) AS cnt
          FROM faculty_subjects fs
          JOIN student_subjects ss ON ss.subject_id = fs.id
          GROUP BY fs.department_id
        ),
        attendance_stats AS (
          SELECT
            fs.department_id,
            COALESCE(SUM(sess.att_count), 0) AS attended,
            COALESCE(SUM(sess.session_count), 0) AS possible
          FROM faculty_subjects fs
          LEFT JOIN (
            SELECT s.subject_id,
                   COUNT(DISTINCT s.id) AS session_count,
                   COUNT(att.id)        AS att_count
            FROM sessions s
            LEFT JOIN attendances att ON att.session_id = s.id
            WHERE s.createdAt >= ${sinceDate}
            GROUP BY s.subject_id
          ) sess ON sess.subject_id = fs.id
          GROUP BY fs.department_id
        ),
        grade_stats AS (
          SELECT
            fs.department_id,
            SUM(CASE WHEN sc.value REGEXP '^-?[0-9]+(\\.[0-9]+)?$'
                AND CAST(sc.value AS DECIMAL(18,6)) >= COALESCE(col.passThreshold, col.maxPoints * 0.51, 0)
              THEN 1 ELSE 0 END) AS passed,
            SUM(CASE WHEN sc.value REGEXP '^-?[0-9]+(\\.[0-9]+)?$' THEN 1 ELSE 0 END) AS graded
          FROM faculty_subjects fs
          JOIN score_sheets sh ON sh.subject_id = fs.id
          JOIN score_columns col ON col.sheet_id = sh.id AND col.type IN ('number', 'formula')
          JOIN score_rows sr ON sr.sheet_id = sh.id
          JOIN score_cells sc ON sc.row_id = sr.id AND sc.column_id = col.id
          GROUP BY fs.department_id
        ),
        buckets AS (
          SELECT id, name FROM faculty_departments
          UNION ALL
          SELECT NULL, 'Unassigned'
        )
        SELECT
          b.id AS department_id,
          b.name AS department_name,
          COALESCE(sc.cnt, 0) AS subject_count,
          COALESCE(ac.cnt, 0) AS assistant_count,
          COALESCE(stc.cnt, 0) AS student_count,
          CASE WHEN COALESCE(att.possible, 0) > 0 THEN att.attended / att.possible * 100 ELSE NULL END AS avg_attendance_rate,
          CASE WHEN COALESCE(gr.graded, 0) > 0 THEN gr.passed / gr.graded * 100 ELSE NULL END AS avg_grade
        FROM buckets b
        LEFT JOIN subject_counts    sc  ON sc.department_id  <=> b.id
        LEFT JOIN assistant_counts  ac  ON ac.department_id  <=> b.id
        LEFT JOIN student_counts    stc ON stc.department_id <=> b.id
        LEFT JOIN attendance_stats  att ON att.department_id <=> b.id
        LEFT JOIN grade_stats       gr  ON gr.department_id  <=> b.id
        ORDER BY (b.id IS NULL) ASC, b.id ASC
      `);

      const comparison: DepartmentComparisonRow[] = mysqlRows<Record<string, unknown>>(rows).map((row) => ({
        departmentId: row.department_id == null ? null : toNumberSafe(row.department_id),
        departmentName: String(row.department_name ?? ""),
        subjectCount: toNumberSafe(row.subject_count),
        assistantCount: toNumberSafe(row.assistant_count),
        studentCount: toNumberSafe(row.student_count),
        avgAttendanceRate: row.avg_attendance_rate == null ? null : Number(row.avg_attendance_rate),
        avgGrade: row.avg_grade == null ? null : Number(row.avg_grade),
      }));

      return comparison;
    });
  }
}
