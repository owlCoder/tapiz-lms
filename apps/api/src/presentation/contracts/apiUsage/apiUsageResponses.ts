import { z } from "zod";

const totalsSchema = z.object({
  requests: z.number().int().nonnegative(),
  success: z.number().int().nonnegative(),
  redirects: z.number().int().nonnegative(),
  clientErrors: z.number().int().nonnegative(),
  serverErrors: z.number().int().nonnegative(),
  latencySumMs: z.number().nonnegative(),
  latencyMaxMs: z.number().nonnegative(),
  averageLatencyMs: z.number().nonnegative(),
});

const quotaUsageSchema = z.object({
  apiKeyId: z.number().int().positive(),
  budget: z.number().int().positive(),
  used: z.number().int().nonnegative(),
  percentage: z.number().nonnegative(),
  enabled: z.boolean(),
});

export const apiUsageSummarySchema = z.object({
  from: z.string().datetime(),
  to: z.string().datetime(),
  totals: totalsSchema,
  quota: quotaUsageSchema.nullable(),
});

export const apiUsageSeriesSchema = z.array(z.object({
  bucketStart: z.string().datetime(),
  requests: z.number().int().nonnegative(),
  success: z.number().int().nonnegative(),
  redirects: z.number().int().nonnegative(),
  clientErrors: z.number().int().nonnegative(),
  serverErrors: z.number().int().nonnegative(),
  latencySumMs: z.number().nonnegative(),
  latencyMaxMs: z.number().nonnegative(),
  averageLatencyMs: z.number().nonnegative(),
}));

export const apiUsageQuotaSchema = z.object({
  apiKeyId: z.number().int().positive(),
  monthlyRequestBudget: z.number().int().positive(),
  warningThresholds: z.array(z.number().int().min(1).max(100)),
  enabled: z.boolean(),
  createdBy: z.number().int().positive(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const apiUsageAlertSchema = z.object({
  id: z.number().int().positive(),
  apiKeyId: z.number().int().positive(),
  periodStart: z.string(),
  threshold: z.number().int().min(1).max(100),
  observedRequests: z.number().int().nonnegative(),
  budget: z.number().int().positive(),
  createdAt: z.string().datetime(),
  acknowledgedAt: z.string().datetime().nullable(),
  acknowledgedBy: z.number().int().positive().nullable(),
});

export const apiUsageAlertListSchema = z.array(apiUsageAlertSchema);

export const apiUsageFlushResultSchema = z.object({
  bucketStart: z.string().datetime(),
  buckets: z.number().int().nonnegative(),
  alertsCreated: z.number().int().nonnegative(),
});
