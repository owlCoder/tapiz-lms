import type { EmailLocale } from "../core/emailLayout";

export type LicensePlan = "starter" | "pro" | "institution";

export interface SendLicenseExpiryReminderBody {
  to: string;
  key: string;
  plan: LicensePlan;
  expiresAt?: string | null;
  daysUntilExpiry: number;
  appName?: string;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
