import type { License, LicenseBoundType, LicenseStatus } from "../../models/License";
import type { PlanType } from "../../types";

export interface IssueLicenseDto {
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

export interface ActivateLicenseDto {
  key: string;
  boundType: LicenseBoundType;
  boundId: number;
}

export interface AdminActivateLicenseDto extends ActivateLicenseDto {}

export interface LicenseListQueryDto {
  status?: LicenseStatus;
  plan?: PlanType;
  isTrial?: boolean;
  search?: string;
}

export interface ExtendLicenseDto {
  expiresAt?: string | null;
  addDays?: number | null;
}

export interface RevokeLicenseDto {
  reason?: string | null;
}

export interface SendLicenseDto {
  to?: string | null;
}

export interface LicenseActionResultDto {
  license: License;
  message: string;
}
