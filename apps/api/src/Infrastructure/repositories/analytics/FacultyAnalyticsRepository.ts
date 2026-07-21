import { eq, and, count, gte, lte, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { subjects, quizzes, posts, sessions, assistants, students } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type {
  AssistantWorkloadKpi,
  FacultyHealthScore,
  FacultyKpiSummary,
  HealthScoreBand,
  HealthSubScore,
  SubjectActivityKpi,
} from "../../../Domain/dto/analytics/FacultyAnalyticsDto";
import type { IFacultyAnalyticsRepository } from "../../../Domain/repositories/analytics/IFacultyAnalyticsRepository";

function toNumberSafe(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Composite health-score weights (sum to 1). Tunable — see `FacultyAnalyticsRepository.getHealthScore`
 * doc comment for rationale. Kept as a module constant (not config) since it's a product/UX decision,
 * not an env-driven tunable.
 */
const HEALTH_SCORE_WEIGHTS = {
  attendance: 0.35,
  grades: 0.30,
  activity: 0.20,
  licenseUtilization: 0.15,
} as const;

function bandFor(score: number): HealthScoreBand {
  if (score >= 75) return "green";
  if (score >= 50) return "yellow";
  return "red";
}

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
   * 0-100 number + green/yellow/red band, composed from 4 sub-scores (weights in `HEALTH_SCORE_WEIGHTS`):
   *
   * 1. **Attendance** (35%): faculty-wide average attendance rate — `SUM(attendances) / SUM(enrolledCount
   *    * sessionCount)` across all of the faculty's subjects' sessions created since `sinceDate`. Same
   *    ratio `ReportBaseService`/`AttendanceStatisticsRepository` use per-subject, rolled up faculty-wide.
   *    A faculty with no sessions in the window scores `100` (nothing to be unhealthy about) rather than
   *    `0`, matching how `avgAttendanceRate: null` was previously treated as "no data" elsewhere.
   * 2. **Grades** (30%): faculty-wide pass-rate — for every numeric/formula score column across the
   *    faculty's active score sheets, `passed = value >= (passThreshold ?? maxPoints * 0.51)` (same 51%
   *    fallback as `ScoreDistributionService`), aggregated `passedCells / gradedCells`. No graded cells
   *    yet → scores `100` (same "no data = neutral-positive" convention as attendance).
   * 3. **Activity** (20%): blend of (a) share of active assistants who logged in within the last 14 days
   *    (`assistants.lastLoginAt`) and (b) content-activity volume from `activity_logs` in the window,
   *    normalized against a light per-assistant-per-week baseline (2 logged actions/assistant/week) so a
   *    single active assistant in a small faculty doesn't get unfairly capped. `50/50` blend.
   * 4. **License utilization** (15%): subjects actually created vs. the faculty's licensed `maxSubjects`
   *    seat limit (active license bound to this faculty). Modeled as a band, not a straight percentage,
   *    because utilization is a "using what you pay for" signal, not a "more is better" one: 0-90% maps
   *    linearly to 0-100 (healthy ramp-up), 90-100% stays at 100 (fully using the plan), and further
   *    over-provisioning above the limit is impossible by construction (subject creation is capped by the
   *    limit elsewhere) so it is not modeled here. No active license/limit → neutral `100` (unlimited/no
   *    constraint to violate), not treated as a red flag on its own.
   *
   * All 4 sub-scores are clamped to [0, 100]; the composite is `round(Σ subScore.score * weight)`, banded
   * `green >= 75`, `yellow >= 50`, else `red` (`bandFor`).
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

      // 1. Attendance sub-score.
      const attRow = attendanceRow.rows[0] as { attended?: number; possible?: number } | undefined;
      const possible = toNumberSafe(attRow?.possible);
      const avgAttendanceRate = possible > 0 ? (toNumberSafe(attRow?.attended) / possible) * 100 : null;
      const attendanceScore = avgAttendanceRate === null ? 100 : Math.min(100, Math.max(0, avgAttendanceRate));

      // 2. Grades sub-score.
      const gRow = gradesRow.rows[0] as { passed?: number; graded?: number } | undefined;
      const graded = toNumberSafe(gRow?.graded);
      const passRate = graded > 0 ? (toNumberSafe(gRow?.passed) / graded) * 100 : null;
      const gradesScore = passRate === null ? 100 : Math.min(100, Math.max(0, passRate));

      // 3. Activity sub-score — 50/50 blend of login recency and content-activity volume.
      const aRow = assistantActivityRow.rows[0] as { total?: number; recent?: number } | undefined;
      const totalAssistants = toNumberSafe(aRow?.total);
      const loginRecencyRate = totalAssistants > 0 ? (toNumberSafe(aRow?.recent) / totalAssistants) * 100 : 100;
      const logCnt = toNumberSafe((logCountRow.rows[0] as { cnt?: number } | undefined)?.cnt);
      const weeksInWindow = Math.max(1, sinceDate ? (Date.now() - sinceDate.getTime()) / (7 * 24 * 60 * 60 * 1000) : 1);
      const baselineLogs = Math.max(1, totalAssistants) * 2 * weeksInWindow; // 2 logged actions/assistant/week
      const activityVolumeRate = Math.min(100, (logCnt / baselineLogs) * 100);
      const activityScore = Math.min(100, Math.max(0, loginRecencyRate * 0.5 + activityVolumeRate * 0.5));

      // 4. License utilization sub-score — linear ramp to 100 at 90% usage, flat at 100 above that.
      const lRow = licenseRow.rows[0] as { subjects_used?: number; max_subjects?: number | null } | undefined;
      const subjectsUsed = toNumberSafe(lRow?.subjects_used);
      const maxSubjects = lRow?.max_subjects == null ? null : toNumberSafe(lRow.max_subjects);
      const utilizationRate = maxSubjects && maxSubjects > 0 ? (subjectsUsed / maxSubjects) * 100 : null;
      const licenseScore = utilizationRate === null ? 100 : Math.min(100, Math.max(0, (utilizationRate / 90) * 100));

      const attendance: HealthSubScore = {
        score: round1(attendanceScore),
        weight: HEALTH_SCORE_WEIGHTS.attendance,
        detail: { avgAttendanceRate: avgAttendanceRate === null ? null : round1(avgAttendanceRate) },
      };
      const grades: HealthSubScore = {
        score: round1(gradesScore),
        weight: HEALTH_SCORE_WEIGHTS.grades,
        detail: { passRate: passRate === null ? null : round1(passRate), gradedCells: graded },
      };
      const activity: HealthSubScore = {
        score: round1(activityScore),
        weight: HEALTH_SCORE_WEIGHTS.activity,
        detail: {
          loginRecencyRate: round1(loginRecencyRate),
          activityLogCount: logCnt,
          activeAssistants: totalAssistants,
        },
      };
      const licenseUtilization: HealthSubScore = {
        score: round1(licenseScore),
        weight: HEALTH_SCORE_WEIGHTS.licenseUtilization,
        detail: { subjectsUsed, maxSubjects, utilizationRate: utilizationRate === null ? null : round1(utilizationRate) },
      };

      const composite = Math.round(
        attendance.score * attendance.weight
        + grades.score * grades.weight
        + activity.score * activity.weight
        + licenseUtilization.score * licenseUtilization.weight,
      );

      return Ok({
        score: composite,
        band: bandFor(composite),
        attendance,
        grades,
        activity,
        licenseUtilization,
      });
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
}
