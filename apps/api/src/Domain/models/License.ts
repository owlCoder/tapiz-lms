import type { PlanType } from "../types";

export const LICENSE_STATUSES = ["unused", "active", "revoked", "expired", "deactivated"] as const;
export type LicenseStatus = (typeof LICENSE_STATUSES)[number];
export type LicenseBoundType = "faculty" | "university";

export interface License {
  id: number;
  key: string;
  plan: PlanType;
  status: LicenseStatus;
  maxSubjects: number | null;
  maxStorageBytes: number | null;
  boundType: LicenseBoundType | null;
  boundId: number | null;
  /**
   * Naziv vezane institucije (faculties.name / universities.name), razrešen JOIN-om
   * u list(). null za nevezane licence ili kad ime nije dostupno. Read-only prikaz —
   * ne perzistira se na licenci (izvor istine je institucija).
   */
  boundName: string | null;
  issuedToEmail: string | null;
  notes: string | null;
  discountNote: string | null;
  isTrial: boolean;
  trialDays: number | null;
  issuedBy: number | null;
  issuedAt: Date;
  activatedAt: Date | null;
  expiresAt: Date | null;
  lastReminderSentAt: Date | null;
  revokedAt: Date | null;
  revokedReason: string | null;
  supersedesLicenseId: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface EffectiveLicenseSnapshot {
  plan: PlanType;
  licenseId: number | null;
  licenseActive: boolean;
  licenseExpiresAt: string | null;
  status: LicenseStatus | "none";
  isTrial: boolean;
  graceUntil: string | null;
  /**
   * Early-renewal discount eligibility, derived from `licenseExpiresAt` vs "now" at read time
   * (never persisted into the cached snapshot — see `Application/services/license/earlyRenewal.ts`).
   * `true` only for an active, non-trial license whose days-until-expiry falls within
   * `[EARLY_RENEWAL_DAYS_THRESHOLD_MIN, EARLY_RENEWAL_DAYS_THRESHOLD_MAX]`.
   */
  earlyRenewalEligible: boolean;
  /** Percentage off the renewal price when `earlyRenewalEligible` is true, else `null`. */
  earlyRenewalDiscountPercent: number | null;
}
