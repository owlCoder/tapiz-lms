import { z } from "zod";
import { LICENSE_STATUSES } from "../../../Domain/models/License";
import { PLAN_TYPES } from "../../../Domain/types";

const planTypeSchema = z.enum(PLAN_TYPES);
const licenseStatusSchema = z.enum(LICENSE_STATUSES);

/** Mirrors `Domain/models/License.ts`'s `EffectiveLicenseSnapshot`. */
const effectiveLicenseSnapshotSchema = z.object({
  plan: planTypeSchema,
  licenseId: z.int().nullable(),
  licenseActive: z.boolean(),
  licenseExpiresAt: z.string().nullable(),
  status: z.union([licenseStatusSchema, z.literal("none")]),
  isTrial: z.boolean(),
  graceUntil: z.string().nullable(),
  /** Early-renewal discount eligibility — see `Application/services/license/earlyRenewal.ts`. */
  earlyRenewalEligible: z.boolean(),
  earlyRenewalDiscountPercent: z.int().nullable(),
});

/**
 * Mirrors `licenseRoutes.ts`'s `GET /current` handler: a `faculty_manager` with a resolved
 * `licenseId` gets the snapshot augmented with `activationId`/`licenseKey`; every other caller
 * (other roles, or a faculty_manager with no active license) gets the bare snapshot, so both
 * extra fields are optional rather than a `oneOf` — the generator would otherwise flatten a
 * union into a single model with `licenseKey` looking non-optional, breaking Kotlin deserialization
 * for the (more common) bare-snapshot response.
 */
export const licenseCurrentResultSchema = effectiveLicenseSnapshotSchema.extend({
  activationId: z.int().nullable().optional(),
  licenseKey: z.string().optional(),
});

/** Mirrors `Domain/models/License.ts`'s `License`. */
const licenseSchema = z.object({
  id: z.int(),
  key: z.string(),
  plan: planTypeSchema,
  status: licenseStatusSchema,
  maxSubjects: z.int().nullable(),
  maxStorageBytes: z.int().nullable(),
  boundType: z.enum(["faculty", "university"]).nullable(),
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

/** Mirrors `Domain/dto/license/licenseDtos.ts`'s `LicenseActionResultDto`. */
export const licenseActivateResultSchema = z.object({
  license: licenseSchema,
  message: z.string(),
});
