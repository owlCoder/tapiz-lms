import { eq, and, count, gte, lte, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { subjects, quizzes, posts, sessions, assistants, students } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type {
  AssistantWorkloadKpi,
  DepartmentComparisonRow,
  FacultyHealthScore,
  FacultyKpiSummary,
  SubjectActivityKpi,
} from "../../../Domain/dto/analytics/FacultyAnalyticsDto";
import type { IFacultyAnalyticsRepository } from "../../../Domain/repositories/analytics/IFacultyAnalyticsRepository";
import { computeHealthScore, toNumberSafe } from "./healthScoreCalculator";

export class FacultyAnalyticsRepository implements IFacultyAnalyticsRepository {
  constructor(private readonly db: Db) {}

  async getKpiSummary(facultyId: number, sinceDate: Date): Promise<Result<FacultyKpiSummary>> {
    try {
      // 1. Get subjects for this faculty via assistant → facultyId join
      const subjectRows = await this.db
        .select({ id: subjects.id, name: subjects.name })
        .from(subjects)
        .innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
        .where(eq(assistants.facultyId, facultyId));

      if (subjectRows.length === 0) {
        return Ok({ subjectActivity: [], atRiskStudents: [], totalActiveAssistants: 0, totalActiveStudents: 0 });
      }

      const subjectIds = subjectRows.map(s => s.id);

      // Build an inline SQL array literal for subject IDs
      const subjectIdsSql = sql`ARRAY[${sql.join(subjectIds.map(id => sql`${id}`), sql`, `)}]::int[]`;

      const now = new Date();

      // 2. Count active quizzes per subject (opensAt <= now <= closesAt)
      const quizCounts = await this.db
        .select({ subject_id: quizzes.subject_id, cnt: count() })
        .from(quizzes)
        .where(and(
          sql`${quizzes.subject_id} = ANY(${subjectIdsSql})`,
          lte(quizzes.opensAt, now),
          gte(quizzes.closesAt, now),
        ))
        .groupBy(quizzes.subject_id);

      // 3. Count published posts per subject since sinceDate
      const postCounts = await this.db
        .select({ subject_id: posts.subject_id, cnt: count() })
        .from(posts)
        .where(and(
          sql`${posts.subject_id} = ANY(${subjectIdsSql})`,
          gte(posts.createdAt, sinceDate),
          eq(posts.isPublished, true),
        ))
        .groupBy(posts.subject_id);

      // 4. Count sessions per subject since sinceDate
      const sessionCounts = await this.db
        .select({ subject_id: sessions.subject_id, cnt: count() })
        .from(sessions)
        .where(and(
          sql`${sessions.subject_id} = ANY(${subjectIdsSql})`,
          gte(sessions.createdAt, sinceDate),
        ))
        .groupBy(sessions.subject_id);

      // 5. Active assistants in faculty
      const assistantCountRow = await this.db
        .select({ cnt: count() })
        .from(assistants)
        .where(and(eq(assistants.facultyId, facultyId), eq(assistants.isActive, true)));

      // 6. Active students in faculty
      const studentCountRow = await this.db
        .select({ cnt: count() })
        .from(students)
        .where(and(eq(students.facultyId, facultyId), eq(students.isActive, true)));

      const quizMap    = new Map(quizCounts.map(q    => [q.subject_id, q.cnt]));
      const postMap    = new Map(postCounts.map(p    => [p.subject_id, p.cnt]));
      const sessionMap = new Map(sessionCounts.map(s => [s.subject_id, s.cnt]));

      const subjectActivity: SubjectActivityKpi[] = subjectRows.map(s => ({
        subjectId:        s.id,
        subjectName:      s.name,
        activeQuizCount:  Number(quizMap.get(s.id) ?? 0),
        postCount:        Number(postMap.get(s.id) ?? 0),
        sessionCount:     Number(sessionMap.get(s.id) ?? 0),
        avgAttendanceRate: null,
      }));

      return Ok({
        subjectActivity,
        atRiskStudents:        [],
        totalActiveAssistants: Number(assistantCountRow[0]?.cnt ?? 0),
        totalActiveStudents:   Number(studentCountRow[0]?.cnt ?? 0),
      });
    } catch {
      return Err("Greška pri učitavanju analitike", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * Deterministic weighted "Institution Health Score" for a faculty manager's faculty — a single
   * 0-100 number + green/yellow/red band, composed from 4 sub-scores. Runs 5 read-only queries
   * (attendance, grades, assistant login recency, activity-log volume, license utilization) and
   * hands the raw rows to `computeHealthScore` (`healthScoreCalculator.ts`) for the actual scoring
   * — see that function's doc comment for the weighting/banding rationale.
   */
  async getHealthScore(facultyId: number, sinceDate: Date): Promise<Result<FacultyHealthScore>> {
    try {
      const [attendanceRow, gradesRow, assistantActivityRow, logCountRow, licenseRow] = await Promise.all([
        // Attendance: faculty-wide attended / (enrolled * sessions), sessions created since sinceDate.
        this.db.execute(sql`
          SELECT
            COALESCE(SUM(sess.att_count), 0)::float AS attended,
            COALESCE(SUM(ss.enrolled_count * sess.session_count), 0)::float AS possible
          FROM subjects sub
          JOIN assistants a ON a.id = sub.assistant_id
          LEFT JOIN (
            SELECT subject_id, COUNT(*)::int AS enrolled_count
            FROM student_subjects
            GROUP BY subject_id
          ) ss ON ss.subject_id = sub.id
          LEFT JOIN (
            SELECT s.subject_id,
                   COUNT(DISTINCT s.id)::int AS session_count,
                   COUNT(att.id)::int        AS att_count
            FROM sessions s
            LEFT JOIN attendances att ON att.session_id = s.id
            WHERE s."createdAt" >= ${sinceDate}
            GROUP BY s.subject_id
          ) sess ON sess.subject_id = sub.id
          WHERE a."facultyId" = ${facultyId}
        `),
        // Grades: pass-rate across numeric/formula score-column cells for the faculty's score sheets.
        this.db.execute(sql`
          SELECT
            COUNT(*) FILTER (
              WHERE sc.value ~ '^-?[0-9]+(\\.[0-9]+)?$'
                AND sc.value::float >= COALESCE(col."passThreshold", col."maxPoints" * 0.51, 0)
            )::float AS passed,
            COUNT(*) FILTER (WHERE sc.value ~ '^-?[0-9]+(\\.[0-9]+)?$')::float AS graded
          FROM score_sheets sh
          JOIN subjects sub ON sub.id = sh.subject_id
          JOIN assistants a ON a.id = sub.assistant_id
          JOIN score_columns col ON col.sheet_id = sh.id AND col.type IN ('number', 'formula')
          JOIN score_rows sr ON sr.sheet_id = sh.id
          JOIN score_cells sc ON sc.row_id = sr.id AND sc.column_id = col.id
          WHERE a."facultyId" = ${facultyId}
        `),
        // Activity (a): active assistants vs. those who logged in within the last 14 days.
        this.db.execute(sql`
          SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE "lastLoginAt" >= ${new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)})::int AS recent
          FROM assistants
          WHERE "facultyId" = ${facultyId} AND "isActive" = TRUE
        `),
        // Activity (b): content-activity log volume in the window (join through assistants, same as
        // ActivityLogRepository.getByFaculty — activity_logs.faculty_id is never populated at write time).
        // activity_logs uses plain snake_case DB columns (assistant_id/created_at), unlike assistants/
        // subjects/sessions which have explicit camelCase DB column names — no quoting needed here.
        this.db.execute(sql`
          SELECT COUNT(*)::int AS cnt
          FROM activity_logs al
          JOIN assistants a ON a.id = al.assistant_id
          WHERE a."facultyId" = ${facultyId} AND al.created_at >= ${sinceDate}
        `),
        // License utilization: subjects created vs. the faculty's active license seat limit.
        // licenses uses plain snake_case DB columns (bound_type/bound_id/activated_at/max_subjects) —
        // no quoting needed, unlike assistants/subjects/sessions.
        this.db.execute(sql`
          SELECT
            (SELECT COUNT(*)::int FROM subjects sub JOIN assistants a ON a.id = sub.assistant_id
              WHERE a."facultyId" = ${facultyId}) AS subjects_used,
            (SELECT max_subjects FROM licenses
              WHERE bound_type = 'faculty' AND bound_id = ${facultyId} AND status = 'active'
              ORDER BY activated_at DESC NULLS LAST LIMIT 1) AS max_subjects
        `),
      ]);

      return Ok(computeHealthScore({
        attendance: attendanceRow.rows[0] as { attended?: number; possible?: number } | undefined,
        grades: gradesRow.rows[0] as { passed?: number; graded?: number } | undefined,
        assistantActivity: assistantActivityRow.rows[0] as { total?: number; recent?: number } | undefined,
        logCount: logCountRow.rows[0] as { cnt?: number } | undefined,
        license: licenseRow.rows[0] as { subjects_used?: number; max_subjects?: number | null } | undefined,
        sinceDate,
      }));
    } catch {
      return Err("Greška pri učitavanju ocene stanja fakulteta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * Per-assistant workload for a faculty manager's staff-directory view: how many subjects each
   * active assistant covers (as owner via `subjects.assistant_id` OR as co-assistant via
   * `subject_assistants`, deduplicated), how many sessions were created across those subjects
   * since `sinceDate`, and how many distinct students are enrolled across them.
   */
  async getAssistantWorkload(facultyId: number, sinceDate: Date): Promise<Result<AssistantWorkloadKpi[]>> {
    try {
      const rows = await this.db.execute(sql`
        WITH assistant_subjects AS (
          SELECT sub.assistant_id AS assistant_id, sub.id AS subject_id
          FROM subjects sub
          JOIN assistants a ON a.id = sub.assistant_id
          WHERE a."facultyId" = ${facultyId} AND a."isActive" = TRUE
          UNION
          SELECT sa.assistant_id, sa.subject_id
          FROM subject_assistants sa
          JOIN assistants a ON a.id = sa.assistant_id
          WHERE a."facultyId" = ${facultyId} AND a."isActive" = TRUE
        )
        SELECT
          a.id AS assistant_id,
          a."firstName" AS first_name,
          a."lastName" AS last_name,
          COUNT(DISTINCT asub.subject_id)::int AS subject_count,
          COUNT(DISTINCT s.id) FILTER (WHERE s."createdAt" >= ${sinceDate})::int AS session_count,
          COUNT(DISTINCT ss.student_id)::int AS student_count
        FROM assistants a
        LEFT JOIN assistant_subjects asub ON asub.assistant_id = a.id
        LEFT JOIN sessions s ON s.subject_id = asub.subject_id
        LEFT JOIN student_subjects ss ON ss.subject_id = asub.subject_id
        WHERE a."facultyId" = ${facultyId} AND a."isActive" = TRUE
        GROUP BY a.id, a."firstName", a."lastName"
        ORDER BY subject_count DESC, a."lastName" ASC
      `);

      const workload: AssistantWorkloadKpi[] = (rows.rows as Array<Record<string, unknown>>).map((row) => ({
        assistantId: toNumberSafe(row.assistant_id),
        firstName: String(row.first_name ?? ""),
        lastName: String(row.last_name ?? ""),
        subjectCount: toNumberSafe(row.subject_count),
        sessionCount: toNumberSafe(row.session_count),
        studentCount: toNumberSafe(row.student_count),
      }));
      return Ok(workload);
    } catch {
      return Err("Greška pri učitavanju opterećenja asistenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * Cross-department comparison: for every department in the faculty (plus a synthetic
   * "unassigned" bucket for `departmentId IS NULL`), breaks down subject/assistant/student
   * counts, average attendance rate, and average grade pass-rate — the same KPIs
   * `getKpiSummary`/`getHealthScore` compute at faculty level, grouped by department instead.
   * A subject's department comes from `subjects.department_id` directly (not via its assistant) —
   * a subject and its assistant can belong to different departments.
   */
  async getDepartmentComparison(facultyId: number, sinceDate: Date): Promise<Result<DepartmentComparisonRow[]>> {
    try {
      const rows = await this.db.execute(sql`
        WITH faculty_departments AS (
          SELECT id, name FROM departments WHERE faculty_id = ${facultyId}
        ),
        faculty_subjects AS (
          SELECT sub.id, sub.department_id
          FROM subjects sub
          JOIN assistants a ON a.id = sub.assistant_id
          WHERE a."facultyId" = ${facultyId}
        ),
        subject_counts AS (
          SELECT department_id, COUNT(*)::int AS cnt FROM faculty_subjects GROUP BY department_id
        ),
        assistant_counts AS (
          SELECT "departmentId" AS department_id, COUNT(*)::int AS cnt
          FROM assistants
          WHERE "facultyId" = ${facultyId} AND "isActive" = TRUE
          GROUP BY "departmentId"
        ),
        student_counts AS (
          SELECT fs.department_id, COUNT(DISTINCT ss.student_id)::int AS cnt
          FROM faculty_subjects fs
          JOIN student_subjects ss ON ss.subject_id = fs.id
          GROUP BY fs.department_id
        ),
        attendance_stats AS (
          SELECT
            fs.department_id,
            COALESCE(SUM(sess.att_count), 0)::float AS attended,
            COALESCE(SUM(sess.session_count), 0)::float AS possible
          FROM faculty_subjects fs
          LEFT JOIN (
            SELECT s.subject_id,
                   COUNT(DISTINCT s.id)::int AS session_count,
                   COUNT(att.id)::int        AS att_count
            FROM sessions s
            LEFT JOIN attendances att ON att.session_id = s.id
            WHERE s."createdAt" >= ${sinceDate}
            GROUP BY s.subject_id
          ) sess ON sess.subject_id = fs.id
          GROUP BY fs.department_id
        ),
        grade_stats AS (
          SELECT
            fs.department_id,
            COUNT(*) FILTER (
              WHERE sc.value ~ '^-?[0-9]+(\\.[0-9]+)?$'
                AND sc.value::float >= COALESCE(col."passThreshold", col."maxPoints" * 0.51, 0)
            )::float AS passed,
            COUNT(*) FILTER (WHERE sc.value ~ '^-?[0-9]+(\\.[0-9]+)?$')::float AS graded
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
          SELECT NULL::int, 'Unassigned'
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
        LEFT JOIN subject_counts    sc  ON sc.department_id  IS NOT DISTINCT FROM b.id
        LEFT JOIN assistant_counts  ac  ON ac.department_id  IS NOT DISTINCT FROM b.id
        LEFT JOIN student_counts    stc ON stc.department_id IS NOT DISTINCT FROM b.id
        LEFT JOIN attendance_stats  att ON att.department_id IS NOT DISTINCT FROM b.id
        LEFT JOIN grade_stats       gr  ON gr.department_id  IS NOT DISTINCT FROM b.id
        ORDER BY b.id ASC NULLS LAST
      `);

      const comparison: DepartmentComparisonRow[] = (rows.rows as Array<Record<string, unknown>>).map((row) => ({
        departmentId: row.department_id == null ? null : toNumberSafe(row.department_id),
        departmentName: String(row.department_name ?? ""),
        subjectCount: toNumberSafe(row.subject_count),
        assistantCount: toNumberSafe(row.assistant_count),
        studentCount: toNumberSafe(row.student_count),
        avgAttendanceRate: row.avg_attendance_rate == null ? null : Number(row.avg_attendance_rate),
        avgGrade: row.avg_grade == null ? null : Number(row.avg_grade),
      }));

      return Ok(comparison);
    } catch {
      return Err("Greška pri učitavanju poređenja odseka", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
