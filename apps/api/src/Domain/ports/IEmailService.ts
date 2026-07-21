export interface SessionSummaryData {
  subjectName: string;
  sessionNumber: number;
  sessionType: string;
  presentCount: number;
  absentCount: number;
  totalEnrolled: number;
}

export interface WeeklyDigestData {
  subjects: {
    subjectName: string;
    totalSessions: number;
    avgAttendancePct: number;
    studentsAtRiskCount: number;
  }[];
}

export interface IEmailService {
  send2FACode(email: string, code: string): Promise<void>;
  sendPasswordResetLink(email: string, resetLink: string, logoUrl?: string | null): Promise<void>;
  sendSessionSummary(email: string, data: SessionSummaryData): Promise<void>;
  sendWeeklyDigest(email: string, data: WeeklyDigestData): Promise<void>;
}
