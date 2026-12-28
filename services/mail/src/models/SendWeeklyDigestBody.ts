import type { EmailLocale } from "../core/emailLayout";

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
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
