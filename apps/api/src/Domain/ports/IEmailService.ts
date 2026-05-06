export interface SessionSummaryData {
  subjectName: string;
  sessionNumber: number;
  sessionType: string;
  presentCount: number;
  absentCount: number;
  totalEnrolled: number;
}

export interface IEmailService {
  send2FACode(email: string, code: string): Promise<void>;
  sendPasswordResetLink(email: string, resetLink: string): Promise<void>;
  sendSessionSummary(email: string, data: SessionSummaryData): Promise<void>;
}
