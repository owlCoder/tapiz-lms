import type { EmailLocale } from "../core/emailLayout";

export type TimetableChangeNoticeKind = "approved" | "rejected";

export interface SendTimetableChangeNoticeBody {
  to: string;
  kind: TimetableChangeNoticeKind;
  subjectName: string;
  changeType: string;
  decisionNote?: string;
  appName?: string;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
