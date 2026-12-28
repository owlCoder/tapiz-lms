import type { EmailLocale } from "../core/emailLayout";

export interface SendResetPasswordBody {
  to: string;
  link: string;
  appName?: string;
  logoUrl?: string | null;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
