import type { EmailLocale } from "../core/emailLayout";

export interface SendSessionSummaryBody {
  to: string;
  appName?: string;
  subjectName: string;
  sessionNumber: number;
  sessionType: string;
  presentCount: number;
  absentCount: number;
  totalEnrolled: number;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
