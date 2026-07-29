export interface AttendanceStats {
  totalStudents: number;
  totalSessions: number;
  totalAttendances: number;
  perSession: { sessionNumber: string; count: string }[];
  perStudent: { firstName: string; lastName: string; indexNumber: string; smer: string; enrollmentYear: string; count: string }[];
}

export interface AttendanceMatrixRow {
  studentId: number;
  firstName: string;
  lastName: string;
  indexNumber: string;
  smer: string;
  enrollmentYear: string;
  sessions: Record<number, boolean>;
  totalCount: number;
}

export interface AttendanceMatrix {
  sessionNumbers: number[];
  rows: AttendanceMatrixRow[];
  totalSessions: number;
  enrolledCount: number;
}

export interface AttendanceWeeklyPoint {
  weekStart: string;
  sessionCount: number;
  attendanceCount: number;
  enrolledCount: number;
  avgAttendancePct: number;
}

export interface AttendanceWeeklyTrend {
  subjectId: number;
  academicYear: string;
  weeks: AttendanceWeeklyPoint[];
}

/**
 * One (weekday, hour) bucket of the attendance heatmap. Buckets are computed server-side in a
 * fixed timezone (`AttendanceHeatmap.timezone`, Europe/Belgrade), never the browser's zone.
 */
export interface AttendanceHeatmapCell {
  /** ISO weekday in the heatmap's timezone: 1 = Monday … 7 = Sunday. */
  dayOfWeek: number;
  /** Hour of day 0–23 in the heatmap's timezone. */
  hour: number;
  sessionCount: number;
  attendanceCount: number;
  /** attendanceCount / (sessionCount * enrolledCount), whole percent 0–100. */
  attendanceRate: number;
}

export interface AttendanceHeatmap {
  subjectId: number;
  academicYear: string;
  timezone: string;
  enrolledCount: number;
  /** Cells backed by fewer sessions than this are absent from `cells`. */
  minSessions: number;
  suppressedCells: number;
  windowStart: string | null;
  windowEnd: string | null;
  cells: AttendanceHeatmapCell[];
}

export interface AttendanceSubjectSummary {
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  attendedCurrentYear: number;
  totalSessionsCurrentYear: number;
  attendedAllTime: number;
  totalSessionsAllTime: number;
}
