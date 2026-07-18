export type LicensePlan = "starter" | "pro" | "institution";

export interface SendLicenseExpiryReminderBody {
  to: string;
  key: string;
  plan: LicensePlan;
  expiresAt?: string | null;
  daysUntilExpiry: number;
  appName?: string;
}
