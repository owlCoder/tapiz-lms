export interface ReportData {
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  academicYear: string;
  absenceThreshold: number;
  totalSessions: number;
  enrolledCount: number;
  avgAttendancePct: number;
  studentsAtRisk: {
    studentId: number;
    firstName: string;
    lastName: string;
    indexNumber: number;
    smer: string;
    enrollmentYear: number;
    attended: number;
    totalSessions: number;
    attendancePct: number;
    remainingAllowed: number;
  }[];
  sessionAttendance: {
    sessionNumber: number;
    sessionType: string;
    count: number;
    pct: number;
    createdAt: Date;
  }[];
  lowestSessions: { sessionNumber: number; count: number; pct: number }[];
  periodStart: string;
  periodEnd: string;
}