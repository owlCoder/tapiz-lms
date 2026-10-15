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
  /**
   * A one-time set-password URL (`${PUBLIC_CLIENT_URL}/reset-password?token=…`), NOT a password.
   *
   * The roster import stopped generating temporary passwords: hashing one per row cost ~20s for a
   * 300-row import and regularly timed out the invocation after the students were already
   * committed. Accounts are now created with an unauthenticatable placeholder hash and the student
   * sets their own password through this link.
   *
   * The field name is deliberately NOT renamed to `setPasswordLink`. The mail service is a
   * separately deployed repo (`tapiz-services/mail`) that validates this exact key as required and
   * would reject every recipient in the batch the moment this side renamed it — a hard 400 on the
   * whole import's mail leg, which is strictly worse than an inaccurate field name. Renaming is
   * safe only as a follow-up, after the mail service accepts both keys. Until then this name is a
   * wire-compatibility constraint, not a description of the value.
   */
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
