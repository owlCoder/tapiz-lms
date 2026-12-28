import { z } from "zod";
import { DEFAULT_STORAGE_LIMITS } from "../../../Application/services/storage/storageRules";

const scope = z.string().min(1).max(255);

export const storageQuotaListQuerySchema = z.object({ scopePrefix: z.string().max(255).optional() });

export const storageScopeQuerySchema = z.object({ scope });

export const setStorageQuotaSchema = z.object({
  scope,
  limitBytes: z.number().int().positive(),
  softThresholdPct: z.number().int().min(1).max(100).default(80),
});

export const setStorageFileTypePolicySchema = z.object({
  /** `global` (or an empty string) is the rule for everything without its own. */
  scope: z.string().max(255),
  allowedExt: z.array(z.string().min(1).max(20)).min(1),
  allowedMime: z.array(z.string().min(1).max(255)).min(1),
});

/** The free plan is the ceiling: a limit can be lowered and put back, never raised or cleared. */
const limit = (maximum: number) => z.number().int().positive().max(maximum).optional();

export const setStorageLimitsSchema = z.object({
  storageBytesLimit: limit(DEFAULT_STORAGE_LIMITS.storageBytesLimit),
  classAOpsLimit: limit(DEFAULT_STORAGE_LIMITS.classAOpsLimit),
  classBOpsLimit: limit(DEFAULT_STORAGE_LIMITS.classBOpsLimit),
  softThresholdPct: limit(DEFAULT_STORAGE_LIMITS.softThresholdPct),
});

export const storageAuditQuerySchema = z.object({
  scope: z.string().max(255).optional(),
  actor: z.string().max(64).optional(),
  action: z.string().max(64).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  cursor: z.string().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});
