import type { EmailLocale } from "../core/emailLayout";

export type StorageQuotaAlertState = "warning" | "exceeded";

export interface SendStorageQuotaAlertBody {
  to: string;
  scopeLabel: string;
  usedPct: number;
  state: StorageQuotaAlertState;
  appName?: string;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
