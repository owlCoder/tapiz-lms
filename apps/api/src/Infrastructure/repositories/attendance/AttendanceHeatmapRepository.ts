import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { IAttendanceHeatmapRepository } from "../../../Domain/repositories/attendance/IAttendanceHeatmapRepository";
import { AttendanceHeatmap, AttendanceHeatmapCell } from "../../../Domain/dto/attendance/AttendanceHeatmap";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";

/**
 * Fixed display timezone for weekday/hour bucketing.
 *
 * WHY A CONSTANT AND NOT UTC / NOT THE CALLER'S ZONE: the session open timestamp is a
 * `timestamptz`, so bucketing it without an explicit `AT TIME ZONE` would use the server's
 * zone (UTC on Vercel). A 19:00 CEST class stored as 17:00Z would then be reported in the
 * 17:00 bucket, and — worse — a Monday 00:30 CET class would land in Sunday. The product is
 * Serbian and every university timetable in scope is published in local time, so the zone is
 * pinned to Europe/Belgrade. Postgres resolves DST from the tz database, so sessions from
 * CET and CEST halves of the year both bucket to their real local wall-clock hour.
 *
 * If Tapiz ever onboards a university outside this zone, this becomes a per-university
 * setting; it is deliberately NOT a request parameter, because a client-supplied zone would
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
  attendanceCount: unknown;
  enrolledCount: unknown;
  academicYear: unknown;
  windowStart: unknown;
  windowEnd: unknown;
}

export class AttendanceHeatmapRepository implements IAttendanceHeatmapRepository {
  constructor(private readonly db: Db) {}

  async getHeatmap(subjectId: number, minSessions: number): Promise<Result<AttendanceHeatmap>> {
    try {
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
      // `isodow` gives 1=Mon..7=Sun (unlike `dow`, which is 0=Sun) so the grid renders
      // Monday-first without remapping in JS.
      const result = await this.db.execute(sql`
        WITH subj AS (
          SELECT "academic_year" AS "academicYear",
                 CASE
                   WHEN "academic_year" ~ '^[0-9]{4}'
                   THEN (substring("academic_year" from 1 for 4) || '-10-01')::date
                   ELSE '1970-01-01'::date
                 END AS "windowFrom"
          FROM subjects WHERE id = ${subjectId}
        ),
        enrolled AS (
          SELECT COUNT(*)::int AS "enrolledCount"
          FROM student_subjects WHERE subject_id = ${subjectId}
        ),
        local_sessions AS (
          -- lastOpenedAt is the "when class happened" signal, not createdAt: the sessions unique
          -- key (subject, assistant, number, type) has no date, so re-opening the same numbered
          -- session on a later day reuses the row and createdAt stays at the FIRST open, which
          -- filed a re-opened session under the wrong weekday and hour. COALESCE keeps rows
          -- written before the column existed bucketing exactly as they did.
          SELECT se.id,
                 (COALESCE(se."lastOpenedAt", se."createdAt") AT TIME ZONE ${DISPLAY_TIMEZONE}) AS "localTs"
          FROM sessions se, subj
          WHERE se.subject_id = ${subjectId}
            AND COALESCE(se."lastOpenedAt", se."createdAt") >= subj."windowFrom"
        )
        SELECT EXTRACT(ISODOW FROM ls."localTs")::int AS "dayOfWeek",
               EXTRACT(HOUR  FROM ls."localTs")::int AS "hour",
               COUNT(DISTINCT ls.id)::int            AS "sessionCount",
               COUNT(a.id)::int                      AS "attendanceCount",
               (SELECT "enrolledCount" FROM enrolled) AS "enrolledCount",
               (SELECT "academicYear"  FROM subj)     AS "academicYear",
               MIN(ls."localTs")::date::text          AS "windowStart",
               MAX(ls."localTs")::date::text          AS "windowEnd"
        FROM local_sessions ls
        LEFT JOIN attendances a ON a.session_id = ls.id
        GROUP BY 1, 2
        ORDER BY 1, 2
      `);

      const rows = result.rows as unknown as HeatmapRow[];

      // `academicYear`/`enrolledCount` are constant across rows; read them off the first row and
      // fall back to a second lookup only when the subject has no sessions at all in the window.
      let academicYear = rows.length > 0 ? String(rows[0].academicYear ?? "") : "";
      let enrolledCount = rows.length > 0 ? toNumberSafe(rows[0].enrolledCount) : 0;

      if (rows.length === 0) {
        const meta = await this.db.execute(sql`
          SELECT (SELECT "academic_year" FROM subjects WHERE id = ${subjectId}) AS "academicYear",
                 (SELECT COUNT(*)::int FROM student_subjects WHERE subject_id = ${subjectId}) AS "enrolledCount"
        `);
        const metaRow = meta.rows[0] as { academicYear: unknown; enrolledCount: unknown } | undefined;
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
        const denominator = sessionCount * enrolledCount;
        const attendanceRate = denominator > 0 ? Math.round((attendanceCount / denominator) * 100) : 0;

        cells.push({
          dayOfWeek: toNumberSafe(row.dayOfWeek),
          hour: toNumberSafe(row.hour),
          sessionCount,
          attendanceCount,
          attendanceRate,
        });
      }

      return Ok({
        subjectId,
        academicYear,
        timezone: DISPLAY_TIMEZONE,
        enrolledCount,
        minSessions,
        suppressedCells,
        windowStart,
        windowEnd,
        cells,
      });
    } catch {
      return Err("Greška pri učitavanju mape prisustva po terminima", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
