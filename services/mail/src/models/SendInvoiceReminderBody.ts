import type { EmailLocale } from "../core/emailLayout";

export interface SendInvoiceReminderBody {
  to: string;
  number: string;
  buyerName?: string | null;
  totalMinor: number;
  currency: string;
  dueDate?: string | null;
  daysOverdue: number;
  /** 1-based reminder number; the template's tone escalates with it. */
  stage: number;
  appName?: string;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
