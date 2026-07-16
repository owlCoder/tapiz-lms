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
