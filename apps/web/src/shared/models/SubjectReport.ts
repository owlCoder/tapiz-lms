import { SessionAttendance } from "../sessions/SessionAttendance";
import { StudentAtRisk } from "./StudentAtRisk";

export interface SubjectReport {
  subjectId: number;
  subjectName: string;
  academicYear: string;
  subjectCode: string;
  absenceThreshold: number;
  totalSessions: number;
  enrolledCount: number;
  avgAttendancePct: number;
  studentsAtRisk: StudentAtRisk[];
  sessionAttendance: SessionAttendance[];
  lowestSessions: { sessionNumber: number; sessionType?: string; count: number; pct: number }[];
  periodStart: string;
  periodEnd: string;
}
