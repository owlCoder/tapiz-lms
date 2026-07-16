import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { IAttendanceWeeklyTrendRepository } from "../../../Domain/repositories/attendance/IAttendanceWeeklyTrendRepository";
import { AttendanceWeeklyTrend } from "../../../Domain/dto/attendance/AttendanceWeeklyTrend";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";

function toNumberSafe(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number.parseInt(String(value ?? "0"), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export class AttendanceWeeklyTrendRepository implements IAttendanceWeeklyTrendRepository {
  constructor(private readonly db: Db) {}

  async getWeeklyTrend(subjectId: number): Promise<Result<AttendanceWeeklyTrend>> {
    try {
      const subjectResult = await this.db.execute(
        sql`SELECT "academic_year" AS "academicYear" FROM subjects WHERE id = ${subjectId}`,
      );
      const subjectRow = subjectResult.rows[0] as { academicYear: string } | undefined;
      const academicYear = subjectRow?.academicYear ?? "";
      const startYearStr = academicYear.split("/")[0];
      const startYear = Number.parseInt(startYearStr, 10);
      // subjects.academicYear boundaries follow the retention convention (Oct 1 start) —
      // reuse the same threshold so the trend window never exceeds what raw attendance rows
      // actually retain (see RETENTION.md).
      const academicYearStart = Number.isFinite(startYear) ? `${startYear}-10-01` : "1970-01-01";

      const [enrolledResult, weeksResult] = await Promise.all([
        this.db.execute(
          sql`SELECT COUNT(*)::int AS "enrolledCount" FROM student_subjects WHERE subject_id = ${subjectId}`,
        ),
        this.db.execute(
          sql`SELECT date_trunc('week', se."createdAt")::date AS "weekStart",
                     COUNT(DISTINCT se.id)::int AS "sessionCount",
                     COUNT(a.id)::int AS "attendanceCount"
              FROM sessions se
              LEFT JOIN attendances a ON a.session_id = se.id
              WHERE se.subject_id = ${subjectId} AND se."createdAt" >= ${academicYearStart}::date
              GROUP BY 1
              ORDER BY 1 ASC`,
        ),
      ]);

      const enrolledRow = enrolledResult.rows[0] as { enrolledCount: number } | undefined;
      const enrolledCount = toNumberSafe(enrolledRow?.enrolledCount);

      const weeks = (weeksResult.rows as Array<Record<string, unknown>>).map((r) => {
        const sessionCount = toNumberSafe(r.sessionCount);
        const attendanceCount = toNumberSafe(r.attendanceCount);
        const denominator = sessionCount * enrolledCount;
        const avgAttendancePct = denominator > 0 ? Math.round((attendanceCount / denominator) * 100) : 0;
        return {
          weekStart: String(r.weekStart),
          sessionCount,
          attendanceCount,
          enrolledCount,
          avgAttendancePct,
        };
      });

      return Ok({ subjectId, academicYear, weeks });
    } catch {
      return Err("Greška pri učitavanju nedeljnog trenda prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
