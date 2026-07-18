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

export interface AttendanceSubjectSummary {
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  attendedCurrentYear: number;
  totalSessionsCurrentYear: number;
  attendedAllTime: number;
  totalSessionsAllTime: number;
}
