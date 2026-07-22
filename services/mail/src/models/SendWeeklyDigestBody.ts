export interface WeeklyDigestSubjectRow {
  subjectName: string;
  totalSessions: number;
  avgAttendancePct: number;
  studentsAtRiskCount: number;
}

export interface SendWeeklyDigestBody {
  to: string;
  appName?: string;
  subjects: WeeklyDigestSubjectRow[];
}
