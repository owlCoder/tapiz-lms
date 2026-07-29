/**
 * Attendance aggregated by (day-of-week, hour-of-day) so an assistant can spot structurally
 * weak timetable slots (e.g. "Friday 18:00 is always half empty").
 *
 * Design decisions (see AttendanceHeatmapRepository for the SQL that implements them):
 * - Buckets are computed in a FIXED timezone (Europe/Belgrade), never UTC and never the
 *   caller's browser zone, so the same session always lands in the same cell.
 * - Each cell carries an attendance RATE, not a raw scan count — a slot with 2 sessions and
 *   40 scans must not outrank one with 10 sessions and 150.
 * - Cells backed by fewer than `minSessions` sessions are omitted entirely rather than shown
 *   as noise.
 */
export interface AttendanceHeatmapCell {
  /** ISO-8601 weekday in the display timezone: 1 = Monday … 7 = Sunday. */
  dayOfWeek: number;
  /** Hour of day 0–23 in the display timezone (the hour the session was opened). */
  hour: number;
  /** Distinct sessions that fall in this bucket. */
  sessionCount: number;
  /** Raw attendance rows recorded against those sessions. */
  attendanceCount: number;
  /** attendanceCount / (sessionCount * enrolledCount), as a whole percent 0–100. */
  attendanceRate: number;
}

export interface AttendanceHeatmap {
  subjectId: number;
  academicYear: string;
  /** IANA zone the buckets were computed in. Echoed so the UI can label the axis honestly. */
  timezone: string;
  /** Students enrolled in the subject — the per-session denominator. */
  enrolledCount: number;
  /** Suppression threshold actually applied; cells below it are absent from `cells`. */
  minSessions: number;
  /** Buckets dropped by the suppression rule, so the UI can say how much was hidden. */
  suppressedCells: number;
  /**
   * Earliest session date (YYYY-MM-DD, display timezone) included in the aggregate, or null
   * when there are no sessions. The window is bounded by attendance retention, not all-time.
   */
  windowStart: string | null;
  windowEnd: string | null;
  cells: AttendanceHeatmapCell[];
}
