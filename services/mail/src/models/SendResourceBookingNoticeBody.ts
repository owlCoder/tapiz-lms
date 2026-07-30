import type { EmailLocale } from "../core/emailLayout";

export type ResourceBookingNoticeKind = "rejected" | "cancelled" | "approved";

export interface SendResourceBookingNoticeBody {
  to: string;
  kind: ResourceBookingNoticeKind;
  resourceName: string;
  startTime: string;
  endTime: string;
  appName?: string;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
