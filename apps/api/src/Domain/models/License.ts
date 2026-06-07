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
  boundType: LicenseBoundType | null;
  boundId: number | null;
  issuedToEmail: string | null;
  notes: string | null;
  discountNote: string | null;
  isTrial: boolean;
  trialDays: number | null;
  issuedBy: number | null;
  issuedAt: Date;
  activatedAt: Date | null;
  expiresAt: Date | null;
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
}
