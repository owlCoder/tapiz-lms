import type { LicenseBoundType } from "../../models/License";
import type { PlanType } from "../../types";
import type { PlanPrice } from "../../plan/planCatalog";

/**
 * Faculty-manager "budget/cost" dashboard: current plan + its static list price
 * (`planCatalog.ts`'s `PlanPrice` — no queryable real per-faculty price exists yet, see
 * `InvoiceService`'s manually-entered invoice unit prices), storage usage vs. quota
 * (same resolver `BillingUsageService.getUsageSnapshot` uses), and license seats
 * (subjects created vs. the license's `maxSubjects`, `InvoiceRepository.getFacultySeatUsage`).
 * No overage-cost formula is computed — none is modeled anywhere in the codebase today,
 * so usage is only ever shown alongside its quota, never converted into an extra cost.
 */
export interface BillingCostSummaryDto {
  boundType: LicenseBoundType;
  boundId: number;
  plan: PlanType;
  planPrice: PlanPrice;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
  seatsUsed: number;
  seatsQuota: number | null;
}
