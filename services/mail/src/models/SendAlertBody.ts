import type { EmailLocale } from "../core/emailLayout";

export interface SendAlertBody {
  to: string;
  appName?: string;
  /** e.g. "New issue", "Regression", "Spike" */
  trigger: string;
  projectName: string;
  issueTitle: string;
  issueUrl: string;
  timesSeen?: number;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
