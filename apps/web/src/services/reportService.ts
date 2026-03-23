import apiClient from "./apiClient";

export interface StudentAtRisk {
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
}

export interface SessionAttendance {
  sessionNumber: number;
  count: number;
  pct: number;
  createdAt: string;
}

export interface SubjectReport {
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  absenceThreshold: number;
  totalSessions: number;
  enrolledCount: number;
  avgAttendancePct: number;
  studentsAtRisk: StudentAtRisk[];
  sessionAttendance: SessionAttendance[];
  lowestSessions: { sessionNumber: number; count: number; pct: number }[];
  periodStart: string;
  periodEnd: string;
}

export interface ReportResponse {
  period: "weekly" | "monthly";
  reports: SubjectReport[];
}

export const reportService = {
  getWeekly: () => apiClient.get<ReportResponse>("/reports/weekly"),
  getMonthly: () => apiClient.get<ReportResponse>("/reports/monthly"),
};
