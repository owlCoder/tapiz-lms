import { z } from "zod";
import { LICENSE_STATUSES } from "../../../Domain/models/License";
import { PLAN_TYPES } from "../../../Domain/types";

const licenseBoundTypeSchema = z.enum(["faculty", "university"]);

/** Mirrors `Domain/models/License.ts`'s `License`. */
export const licenseSchema = z.object({
  id: z.int(),
  key: z.string(),
  plan: z.enum(PLAN_TYPES),
  status: z.enum(LICENSE_STATUSES),
  maxSubjects: z.int().nullable(),
  maxStorageBytes: z.int().nullable(),
  boundType: licenseBoundTypeSchema.nullable(),
  boundId: z.int().nullable(),
  boundName: z.string().nullable(),
  issuedToEmail: z.string().nullable(),
  notes: z.string().nullable(),
  discountNote: z.string().nullable(),
  isTrial: z.boolean(),
  trialDays: z.int().nullable(),
  issuedBy: z.int().nullable(),
  issuedAt: z.string(),
  activatedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  revokedAt: z.string().nullable(),
  revokedReason: z.string().nullable(),
  supersedesLicenseId: z.int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const licenseListResultSchema = z.array(licenseSchema);

/** Mirrors `Domain/dto/license/licenseDtos.ts`'s `LicenseActionResultDto`. */
export const licenseActionResultSchema = z.object({
  license: licenseSchema,
  message: z.string(),
});
