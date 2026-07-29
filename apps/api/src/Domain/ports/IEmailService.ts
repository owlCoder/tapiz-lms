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

export interface StudentCredentialsRecipient {
  to: string;
  firstName: string;
  temporaryPassword: string;
}

/** Per-recipient outcome — one undeliverable address does not fail the batch. */
export interface StudentCredentialsBatchResult {
  sent: number;
  failed: { to: string; error: string }[];
}

export interface IEmailService {
  send2FACode(email: string, code: string): Promise<void>;
  sendPasswordResetLink(email: string, resetLink: string, logoUrl?: string | null): Promise<void>;
  sendSessionSummary(email: string, data: SessionSummaryData): Promise<void>;
  sendWeeklyDigest(email: string, data: WeeklyDigestData): Promise<void>;
  /**
   * Batched deliberately: the mail service rate-limits per IP and every LMS call shares one egress
   * IP, so a per-student send would throttle a roster import and starve 2FA/reset mail with it.
   */
  sendStudentCredentialsBatch(
    recipients: StudentCredentialsRecipient[],
    loginUrl: string,
    facultyName?: string | null,
    logoUrl?: string | null,
  ): Promise<StudentCredentialsBatchResult>;
}
