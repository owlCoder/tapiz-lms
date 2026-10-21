import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { IAttendanceWeeklyTrendRepository } from "../../../Domain/repositories/attendance/IAttendanceWeeklyTrendRepository";
import { AttendanceWeeklyTrend } from "../../../Domain/dto/attendance/AttendanceWeeklyTrend";
import { MessageCode } from "../../../shared/errorCode";
import { Result } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { mysqlRows } from "../shared/mysqlWrites";

function toNumberSafe(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number.parseInt(String(value ?? "0"), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export class AttendanceWeeklyTrendRepository implements IAttendanceWeeklyTrendRepository {
  constructor(private readonly db: Db) {}

  getWeeklyTrend(subjectId: number): Promise<Result<AttendanceWeeklyTrend>> {
    return repoTry("AttendanceWeeklyTrendRepository.getWeeklyTrend", MessageCode.INTERNAL_ERROR, async () => {
      const subjectResult = await this.db.execute(
        sql`SELECT academic_year AS academicYear FROM subjects WHERE id = ${subjectId}`,
      );
      const subjectRow = mysqlRows<{ academicYear: string }>(subjectResult)[0];
      const academicYear = subjectRow?.academicYear ?? "";
      const startYearStr = academicYear.split("/")[0];
      const startYear = Number.parseInt(startYearStr, 10);
      // subjects.academicYear boundaries follow the retention convention (Oct 1 start) —
      // reuse the same threshold so the trend window never exceeds what raw attendance rows
      // actually retain (see RETENTION.md).
      const academicYearStart = Number.isFinite(startYear) ? `${startYear}-10-01` : "1970-01-01";

      const [enrolledResult, weeksResult] = await Promise.all([
        this.db.execute(
          sql`SELECT COUNT(*) AS enrolledCount FROM student_subjects WHERE subject_id = ${subjectId}`,
        ),
        this.db.execute(
          sql`SELECT DATE_SUB(DATE(se.createdAt), INTERVAL WEEKDAY(se.createdAt) DAY) AS weekStart,
                     -- Terms held that week and students present per term: realizations of one
                     -- term by several assistants count once, as does a student seen at two.
                     COUNT(DISTINCT se.sessionType, se.sessionNumber) AS sessionCount,
                     COUNT(DISTINCT a.student_id, se.sessionType, se.sessionNumber) AS attendanceCount
              FROM sessions se
              LEFT JOIN attendances a ON a.session_id = se.id
              WHERE se.subject_id = ${subjectId} AND se.createdAt >= ${academicYearStart}
              GROUP BY 1
              ORDER BY 1 ASC`,
        ),
      ]);

      const enrolledRow = mysqlRows<{ enrolledCount: number }>(enrolledResult)[0];
      const enrolledCount = toNumberSafe(enrolledRow?.enrolledCount);

      const weeks = mysqlRows<Record<string, unknown>>(weeksResult).map((r) => {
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

      return { subjectId, academicYear, weeks };
    });
  }
}
