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

/** Which cadence produced a digest run. Frames the mail; does not change the data. */
export type DigestMailCadence = "daily" | "weekly";

export interface StaffDigestRecipient {
  to: string;
  subjects: {
    subjectName: string;
    totalSessions: number;
    avgAttendancePct: number;
    studentsAtRiskCount: number;
  }[];
}

export interface StudentDigestRecipient {
  to: string;
  firstName: string;
  deadlines: { subjectName: string; title: string; closesAt: string }[];
  grades: { subjectName: string; columnName: string; points: number; maxPoints: number | null }[];
}

/** Per-recipient outcome of a batch — one undeliverable address does not fail the run. */
export interface DigestBatchResult {
  sent: number;
  failed: { to: string; error: string }[];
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
   * Batched digest sends (#71) — same reason as `sendStudentCredentialsBatch`: the mail service
   * rate-limits per IP and every LMS call shares one egress IP, so one request per recipient would
   * throttle a digest run and starve 2FA/reset mail with it. One request carries up to 100
   * recipients; the caller chunks.
   */
  sendStaffDigestBatch(
    cadence: DigestMailCadence,
    recipients: StaffDigestRecipient[],
    preferencesUrl?: string | null,
  ): Promise<DigestBatchResult>;
  sendStudentDigestBatch(
    cadence: DigestMailCadence,
    recipients: StudentDigestRecipient[],
    preferencesUrl?: string | null,
  ): Promise<DigestBatchResult>;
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
