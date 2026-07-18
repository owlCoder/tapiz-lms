import type { License, LicenseBoundType, LicenseStatus } from "../../models/License";
import type { LicenseListQueryDto } from "../../dto/license/licenseDtos";
import type { PlanType } from "../../types";
import type { Result } from "../../../shared/result";

export interface CreateLicenseData {
  key: string;
  plan: PlanType;
  status: LicenseStatus;
  maxSubjects?: number | null;
  maxStorageBytes?: number | null;
  issuedToEmail?: string | null;
  notes?: string | null;
  discountNote?: string | null;
  isTrial: boolean;
  trialDays?: number | null;
  issuedBy?: number | null;
  expiresAt?: Date | null;
  supersedesLicenseId?: number | null;
}

export interface ILicenseRepository {
  list(query?: LicenseListQueryDto): Promise<Result<License[]>>;
  findById(id: number): Promise<Result<License | null>>;
  findByKey(key: string): Promise<Result<License | null>>;
  findActiveForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<License[]>>;
  create(data: CreateLicenseData): Promise<Result<License>>;
  update(id: number, data: Partial<License>): Promise<Result<License>>;
  markExpired(cutoff: Date): Promise<Result<License[]>>;
  /** Active licenses expiring within `[from, to]` that haven't had a reminder sent yet. */
  findExpiringForReminder(from: Date, to: Date): Promise<Result<License[]>>;
  delete(id: number): Promise<Result<void>>;
}
