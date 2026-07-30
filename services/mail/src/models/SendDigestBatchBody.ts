/**
 * Batched digest sends (#71).
 *
 * ONE request carries every recipient for a cron run, rather than one request per recipient.
 * This service rate-limits per IP and every LMS call arrives from a single shared egress IP, so a
 * per-recipient loop would burn the whole budget and starve 2FA / password-reset mail behind it.
 * Same shape of fix as `SendStudentCredentialsBatchBody`.
 */

/** Which cadence produced this send. Drives subject line and framing, not the data itself. */
export type DigestCadence = "daily" | "weekly";

// ── Staff (assistant) digest ────────────────────────────────────────────────

export interface StaffDigestSubjectRow {
  subjectName: string;
  totalSessions: number;
  avgAttendancePct: number;
  studentsAtRiskCount: number;
}

export interface StaffDigestRecipient {
  to: string;
  subjects: StaffDigestSubjectRow[];
}

export interface SendStaffDigestBatchBody {
  cadence: DigestCadence;
  recipients: StaffDigestRecipient[];
  appName?: string;
  /** Absolute URL to the settings screen where the cadence can be changed or switched off. */
  preferencesUrl?: string | null;
}

// ── Student digest ──────────────────────────────────────────────────────────

/** An assessment the student has not completed yet, with the moment it closes. */
export interface StudentDigestDeadlineRow {
  subjectName: string;
  title: string;
  /** ISO-8601 instant. Rendered as a date by the template; no timezone maths here. */
  closesAt: string;
}

/** A score published since the last digest of this cadence. */
export interface StudentDigestGradeRow {
  subjectName: string;
  columnName: string;
  points: number;
  maxPoints: number | null;
}

export interface StudentDigestRecipient {
  to: string;
  firstName: string;
  deadlines: StudentDigestDeadlineRow[];
  grades: StudentDigestGradeRow[];
}

export interface SendStudentDigestBatchBody {
  cadence: DigestCadence;
  recipients: StudentDigestRecipient[];
  appName?: string;
  preferencesUrl?: string | null;
}
