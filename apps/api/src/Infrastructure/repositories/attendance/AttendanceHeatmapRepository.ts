import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { IAttendanceHeatmapRepository } from "../../../Domain/repositories/attendance/IAttendanceHeatmapRepository";
import { AttendanceHeatmap, AttendanceHeatmapCell } from "../../../Domain/dto/attendance/AttendanceHeatmap";
import { MessageCode } from "../../../shared/errorCode";
import { Result } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { mysqlRows } from "../shared/mysqlWrites";

/**
 * Fixed display timezone for weekday/hour bucketing.
 *
 * WHY A CONSTANT AND NOT UTC / NOT THE CALLER'S ZONE: the session open timestamp is a
 * UTC timestamp, so bucketing it without an explicit timezone conversion would use the server's
 * zone (UTC on Vercel). A 19:00 CEST class stored as 17:00Z would then be reported in the
 * 17:00 bucket, and — worse — a Monday 00:30 CET class would land in Sunday. The product is
 * Serbian and every university timetable in scope is published in local time, so the zone is
 * pinned to Europe/Belgrade. MySQL `CONVERT_TZ` resolves DST when its timezone tables are loaded,
 * so sessions from CET and CEST halves of the year use their local wall-clock hour.
 *
 * If Tapiz ever onboards a university outside this zone, this becomes a per-university setting;
 * it is deliberately NOT a request parameter, because a client-supplied zone would
 * let two assistants see contradictory "facts" about the same timetable.
 */
const DISPLAY_TIMEZONE = "Europe/Belgrade";

/**
 * Suppression threshold: a bucket backed by fewer than this many distinct sessions is dropped
 * rather than rendered. One session in a slot is an anecdote, not a structural pattern, and
 * showing it as a saturated red cell invites exactly the wrong conclusion. Same spirit as the
 * "hidden below N" rule used by the assistant-workload work (#107).
 */
export const HEATMAP_MIN_SESSIONS_DEFAULT = 2;

function toNumberSafe(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number.parseInt(String(value ?? "0"), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

interface HeatmapRow {
  dayOfWeek: unknown;
  hour: unknown;
  sessionCount: unknown;
  expectedSessions: unknown;
  attendanceCount: unknown;
  enrolledCount: unknown;
  academicYear: unknown;
  windowStart: unknown;
  windowEnd: unknown;
}

export class AttendanceHeatmapRepository implements IAttendanceHeatmapRepository {
  constructor(private readonly db: Db) {}

  getHeatmap(subjectId: number, minSessions: number): Promise<Result<AttendanceHeatmap>> {
    return repoTry("AttendanceHeatmapRepository.getHeatmap", MessageCode.INTERNAL_ERROR, async () => {
      // ONE aggregate query. Serverless connection budget (Aiven free tier, pool max 1 per warm
      // instance) forbids per-slot or per-session fan-out, and bucketing in JS would mean
      // fetching every attendance row for the subject. Everything below is GROUP BY in SQL:
      // the enrolled-count and subject metadata ride along as scalar subqueries so the whole
      // thing is a single round trip.
      //
      // Window: bounded by `subjects.academic_year`'s Oct-1 start, mirroring
      // AttendanceWeeklyTrendRepository. Raw `attendances` rows only survive for the current +
      // previous academic year (RETENTION.md) — older years exist only as per-subject totals in
      // `attendance_summaries` with no time-of-day detail, so a heatmap can never cover them.
      //
      // `WEEKDAY` gives 0=Mon..6=Sun; adding one makes the grid render
      // Monday-first without remapping in JS.
      const result = await this.db.execute(sql`
        WITH subj AS (
          SELECT academic_year AS academicYear,
                 CASE
                   WHEN academic_year REGEXP '^[0-9]{4}'
                   THEN STR_TO_DATE(CONCAT(LEFT(academic_year, 4), '-10-01'), '%Y-%m-%d')
                   ELSE CAST('1970-01-01' AS DATE)
                 END AS windowFrom
          FROM subjects WHERE id = ${subjectId}
        ),
        enrolled AS (
          SELECT COUNT(*) AS enrolledCount
          FROM student_subjects WHERE subject_id = ${subjectId}
        ),
        local_sessions AS (
          -- lastOpenedAt is the "when class happened" signal (a same-day re-open refreshes it);
          -- COALESCE keeps rows written before the column existed bucketing on createdAt.
          -- realizations: how many sessions hold the same term. Each realization expects its share
          -- of the class (one assistant's group), not the whole class.
          SELECT se.id,
                 CONVERT_TZ(COALESCE(se.lastOpenedAt, se.createdAt), '+00:00', ${DISPLAY_TIMEZONE}) AS localTs,
                 COUNT(*) OVER (PARTITION BY se.sessionType, se.sessionNumber) AS realizations
          FROM sessions se, subj
          WHERE se.subject_id = ${subjectId}
            AND COALESCE(se.lastOpenedAt, se.createdAt) >= subj.windowFrom
        ),
        bucket_expected AS (
          SELECT WEEKDAY(localTs) + 1 AS dayOfWeek, HOUR(localTs) AS hour, SUM(1 / realizations) AS expectedSessions
          FROM local_sessions GROUP BY 1, 2
        )
        SELECT WEEKDAY(ls.localTs) + 1 AS dayOfWeek,
               HOUR(ls.localTs) AS hour,
               COUNT(DISTINCT ls.id) AS sessionCount,
               MAX(be.expectedSessions) AS expectedSessions,
               COUNT(a.id) AS attendanceCount,
               (SELECT enrolledCount FROM enrolled) AS enrolledCount,
               (SELECT academicYear FROM subj) AS academicYear,
               DATE_FORMAT(MIN(ls.localTs), '%Y-%m-%d') AS windowStart,
               DATE_FORMAT(MAX(ls.localTs), '%Y-%m-%d') AS windowEnd
        FROM local_sessions ls
        JOIN bucket_expected be ON be.dayOfWeek = WEEKDAY(ls.localTs) + 1 AND be.hour = HOUR(ls.localTs)
        LEFT JOIN attendances a ON a.session_id = ls.id
        GROUP BY 1, 2
        ORDER BY 1, 2
      `);

      const rows = mysqlRows<HeatmapRow>(result);

      // `academicYear`/`enrolledCount` are constant across rows; read them off the first row and
      // fall back to a second lookup only when the subject has no sessions at all in the window.
      let academicYear = rows.length > 0 ? String(rows[0].academicYear ?? "") : "";
      let enrolledCount = rows.length > 0 ? toNumberSafe(rows[0].enrolledCount) : 0;

      if (rows.length === 0) {
        const meta = await this.db.execute(sql`
          SELECT (SELECT academic_year FROM subjects WHERE id = ${subjectId}) AS academicYear,
                 (SELECT COUNT(*) FROM student_subjects WHERE subject_id = ${subjectId}) AS enrolledCount
        `);
        const metaRow = mysqlRows<{ academicYear: unknown; enrolledCount: unknown }>(meta)[0];
        academicYear = String(metaRow?.academicYear ?? "");
        enrolledCount = toNumberSafe(metaRow?.enrolledCount);
      }

      let windowStart: string | null = null;
      let windowEnd: string | null = null;
      let suppressedCells = 0;
      const cells: AttendanceHeatmapCell[] = [];

      for (const row of rows) {
        const sessionCount = toNumberSafe(row.sessionCount);
        if (sessionCount < minSessions) {
          suppressedCells++;
          continue;
        }

        // WINDOW ACCUMULATION MUST FOLLOW THE SUPPRESSION GUARD, NOT PRECEDE IT.
        // Two reasons, and the first is the one that bites:
        //
        // 1. Honesty. The window is the caption for the grid the user actually sees. Widening it
        //    with buckets that were dropped produced a grid showing a single March slot under a
        //    range claiming October-to-June, i.e. a caption describing data that is not on screen.
        //
        // 2. Privacy. `minSessions` exists precisely so a small-N bucket is not disclosed. A range
        //    stretched by a suppressed bucket re-leaks what the guard just withheld: that activity
        //    occurred outside the rendered span. Suppression that survives in an aggregate is not
        //    suppression.
        //
        // Consequence, and it is intended: when every bucket is suppressed, both bounds stay null
        // rather than describing an invisible grid.
        const rowStart = row.windowStart == null ? null : String(row.windowStart);
        const rowEnd = row.windowEnd == null ? null : String(row.windowEnd);
        if (rowStart && (windowStart === null || rowStart < windowStart)) windowStart = rowStart;
        if (rowEnd && (windowEnd === null || rowEnd > windowEnd)) windowEnd = rowEnd;

        const attendanceCount = toNumberSafe(row.attendanceCount);
        // DENOMINATOR: expected scans = sessions in this bucket x students enrolled in the
        // subject. Enrollment is a subject-level snapshot (there is no per-session roster), so
        // this is "share of the class that showed up", comparable across buckets — which a raw
        // scan count is not. With no enrolled students the rate is undefined, reported as 0
        // alongside a sessionCount the UI still shows so the cell is readable as "no basis".
        // A session that is one of N realizations of its term expects 1/N of the class.
        const expectedSessions = Number(row.expectedSessions ?? sessionCount) || sessionCount;
        const denominator = expectedSessions * enrolledCount;
        const attendanceRate = denominator > 0 ? Math.round((attendanceCount / denominator) * 100) : 0;

        cells.push({
          dayOfWeek: toNumberSafe(row.dayOfWeek),
          hour: toNumberSafe(row.hour),
          sessionCount,
          attendanceCount,
          attendanceRate,
        });
      }

      return {
        subjectId,
        academicYear,
        timezone: DISPLAY_TIMEZONE,
        enrolledCount,
        minSessions,
        suppressedCells,
        windowStart,
        windowEnd,
        cells,
      };
    });
  }
}
