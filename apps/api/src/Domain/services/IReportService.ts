import { Result } from "../../core/Result";

export interface ReportData {
  subjectId: number;
  subjectName: string;
  subjectCode: string;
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
    count: number;
    pct: number;
    createdAt: string;
  }[];
  lowestSessions: { sessionNumber: number; count: number; pct: number }[];
  periodStart: string;
  periodEnd: string;
}

export interface IReportService {
  buildReport(assistantId: number, periodDays: number): Promise<Result<ReportData[]>>;
}
