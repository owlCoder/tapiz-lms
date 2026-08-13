import { z } from "zod";
import { PLAN_TYPES } from "../../../Domain/types";

export const billingUsageSnapshotSchema = z.object({
  boundType: z.enum(["faculty", "university"]),
  boundId: z.int(),
  activeStudentCount: z.int(),
  storageBytesUsed: z.int(),
  storageBytesQuota: z.int().nullable(),
  periodStart: z.string(),
  periodEnd: z.string(),
});

export const billingUsageForecastSchema = z.object({
  boundType: z.enum(["faculty", "university"]),
  boundId: z.int(),
  sampleSize: z.int(),
  storageBytesPerDayTrend: z.number(),
  daysUntilStorageQuotaExceeded: z.int().nullable(),
});

export const facultyUsageRowSchema = z.object({
  facultyId: z.int(),
  facultyName: z.string(),
  activeStudentCount: z.int(),
  storageBytesUsed: z.int(),
  storageBytesQuota: z.int().nullable(),
});

export const universityUsageOverviewSchema = z.object({
  universityId: z.int(),
  universityName: z.string(),
  activeStudentCount: z.int(),
  storageBytesUsed: z.int(),
  storageBytesQuota: z.int().nullable(),
  faculties: z.array(facultyUsageRowSchema),
});

export const billingUsageOverviewListSchema = z.array(universityUsageOverviewSchema);

/** Mirrors `Domain/plan/planCatalog.ts`'s `PlanPrice`. */
export const planPriceSchema = z.object({
  amountMinor: z.int(),
  currency: z.literal("RSD"),
  period: z.literal("month"),
});

/** Mirrors `Domain/dto/billing/billingCostSummaryDto.ts`'s `BillingCostSummaryDto`. */
export const billingCostSummarySchema = z.object({
  boundType: z.enum(["faculty", "university"]),
  boundId: z.int(),
  plan: z.enum(PLAN_TYPES),
  planPrice: planPriceSchema,
  storageBytesUsed: z.int(),
  storageBytesQuota: z.int().nullable(),
  seatsUsed: z.int(),
  seatsQuota: z.int().nullable(),
});
