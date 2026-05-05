export interface AttendanceStats {
  totalStudents: number;
  totalSessions: number;
  totalAttendances: number;
  perSession: { sessionId: string; sessionNumber: string; sessionType: string; count: string }[];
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
