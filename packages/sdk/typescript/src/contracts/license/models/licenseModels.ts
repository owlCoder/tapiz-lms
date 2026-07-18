import type { PlanType } from "../../plan/models/planConfig";

export type LicenseStatus = "unused" | "active" | "revoked" | "expired" | "deactivated";
export type LicenseBoundType = "faculty" | "university";

export interface LicenseDto {
  id: number;
  key: string;
  plan: PlanType;
  status: LicenseStatus;
  maxSubjects: number | null;
  maxStorageBytes: number | null;
  boundType: LicenseBoundType | null;
  boundId: number | null;
  /** Naziv vezane institucije (read-only, razrešen na serveru u listi). */
  boundName: string | null;
  issuedToEmail: string | null;
  notes: string | null;
  discountNote: string | null;
  isTrial: boolean;
  trialDays: number | null;
  issuedBy: number | null;
  issuedAt: string;
  activatedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  revokedReason: string | null;
  supersedesLicenseId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface EffectiveLicenseSnapshot {
  plan: PlanType;
  licenseId: number | null;
  activationId?: number | null;
  licenseKey?: string | null;
  licenseActive: boolean;
  licenseExpiresAt: string | null;
  status: LicenseStatus | "none";
  isTrial: boolean;
  graceUntil: string | null;
  /** Early-renewal discount eligibility — see `apps/api`'s `Application/services/license/earlyRenewal.ts`. */
  earlyRenewalEligible: boolean;
  earlyRenewalDiscountPercent: number | null;
}

export interface IssueLicensePayload {
  plan: PlanType;
  durationDays?: number | null;
  expiresAt?: string | null;
  maxSubjects?: number | null;
  maxStorageBytes?: number | null;
  issuedToEmail?: string | null;
  notes?: string | null;
  discountNote?: string | null;
  isTrial?: boolean;
  trialDays?: number | null;
  supersedesLicenseId?: number | null;
  sendEmail?: boolean;
}

export interface LicenseActionResult {
  license: LicenseDto;
  message: string;
}
