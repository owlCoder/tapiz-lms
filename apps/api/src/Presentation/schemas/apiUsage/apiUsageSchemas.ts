import { z } from "zod";

const positiveId = z.coerce.number().int().positive();
const dateTime = z.string().datetime({ offset: true });

export const apiUsageRangeQuerySchema = z.object({
  from: dateTime.optional(),
  to: dateTime.optional(),
  apiKeyId: positiveId.optional(),
  universityId: positiveId.optional(),
  facultyId: positiveId.optional(),
  operationId: z.string().regex(/^[A-Za-z0-9._:-]{1,120}$/).optional(),
  statusClass: z.enum(["2xx", "3xx", "4xx", "5xx"]).optional(),
});

export const apiUsageApiKeyParamsSchema = z.object({ id: positiveId });

export const apiUsageQuotaBodySchema = z.object({
  monthlyRequestBudget: z.coerce.number().int().positive().max(2_147_483_647),
  warningThresholds: z.array(z.coerce.number().int().min(1).max(100)).min(1).max(6),
  enabled: z.boolean().default(true),
});

export const apiUsageAlertQuerySchema = z.object({
  apiKeyId: positiveId.optional(),
  includeAcknowledged: z.coerce.boolean().default(false),
});

export const apiUsageAlertParamsSchema = z.object({ id: positiveId });
