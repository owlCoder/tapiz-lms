import { z } from "zod";

const state = z.enum(["ok", "warning", "exceeded"]);
const nullableNumber = z.number().nullable();

const quota = z.object({
  scope: z.string(),
  limitBytes: z.number(),
  softThresholdPct: z.number(),
  setBy: z.string(),
  updatedAt: z.string(),
});

export const storageQuotaResultSchema = quota;

export const storageQuotaListSchema = z.array(quota.extend({
  usage: z.object({ usedBytes: z.number(), freeBytes: z.number(), usedPct: z.number(), state }),
}));

export const storageFileTypePolicyResultSchema = z.object({
  scopePrefix: z.string(),
  allowedExt: z.array(z.string()),
  allowedMime: z.array(z.string()),
  setBy: z.string(),
  updatedAt: z.string(),
});

export const storageFileTypePolicyListSchema = z.array(storageFileTypePolicyResultSchema);

const scopeTotal = z.object({ scope: z.string(), usedBytes: z.number(), fileCount: z.number() });

export const storageStatisticsSchema = z.object({
  totalFiles: z.number(),
  totalBytes: z.number(),
  totalObjects: z.number(),
  totalObjectBytes: z.number(),
  dedupRatio: z.number(),
  trend: z.array(z.object({ date: z.string(), bytesAdded: z.number(), filesAdded: z.number() })),
  topScopes: z.array(scopeTotal),
});

export const storageAuditPageSchema = z.object({
  data: z.array(z.object({
    id: z.number(),
    ts: z.string(),
    actor: z.string(),
    action: z.string(),
    scope: z.string().nullable(),
    fileId: z.string().nullable(),
    detail: z.record(z.string(), z.unknown()),
  })),
  nextCursor: z.string().nullable(),
});

const metric = z.object({
  used: z.number(), limit: z.number(), usedPct: z.number(), own: z.number(), account: nullableNumber,
});

const limits = z.object({
  storageBytesLimit: z.number(),
  classAOpsLimit: z.number(),
  classBOpsLimit: z.number(),
  softThresholdPct: z.number(),
});

export const storageBucketUsageSchema = z.object({
  period: z.string(),
  storage: metric,
  classAOps: metric,
  classBOps: metric,
  softThresholdPct: z.number(),
  maximums: limits,
  account: z.object({ configured: z.boolean(), readAt: z.string().nullable() }),
  breakdown: z.array(scopeTotal.extend({ pctOfProviderStorage: nullableNumber })),
});

export const storageLimitsResultSchema = limits.extend({
  setBy: z.string(),
  updatedAt: z.string(),
});

export const storageRuleRemovedSchema = z.object({ success: z.literal(true) });
