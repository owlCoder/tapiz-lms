export type InvoiceStatus = "draft" | "issued" | "paid" | "void";
export type InvoiceBoundType = "faculty" | "university";

export interface InvoiceLineDto {
  id: number;
  invoiceId: number;
  description: string;
  quantity: number;
  unitPriceMinor: number;
  lineSubtotalMinor: number;
  vatRateBps: number;
  lineVatMinor: number;
  lineTotalMinor: number;
  sortOrder: number;
}

export interface InvoiceDto {
  id: number;
  number: string | null;
  status: InvoiceStatus;
  licenseId: number | null;
  boundType: InvoiceBoundType | null;
  boundId: number | null;
  plan: string | null;
  durationDays: number | null;
  buyerName: string | null;
  buyerLegalName: string | null;
  buyerAddress: string | null;
  buyerCity: string | null;
  buyerCountry: string | null;
  buyerPib: string | null;
  buyerVatId: string | null;
  buyerRegistrationNo: string | null;
  buyerEmail: string | null;
  currency: string;
  subtotalMinor: number;
  vatRateBps: number;
  vatMinor: number;
  totalMinor: number;
  issueDate: string | null;
  supplyDate: string | null;
  dueDate: string | null;
  pdfStorageKey: string | null;
  paidAt: string | null;
  paymentRef: string | null;
  voidReason: string | null;
  voidedAt: string | null;
  creditNoteOfId: number | null;
  notes: string | null;
  issuedBy: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceWithLinesDto extends InvoiceDto {
  lines: InvoiceLineDto[];
}

export interface InvoiceActionResult {
  invoice: InvoiceDto;
  message: string;
  /**
   * Ishod vezane licence kod markPaid:
   * - "applied": licenca aktivirana za instituciju,
   * - "skipped": faktura nema boundType/boundId/plan → ništa nije aktivirano,
   * - "failed": izdavanje/aktivacija licence pala (faktura ostaje plaćena),
   * - null/undefined: akcija ne dira licencu.
   */
  licenseResult?: "applied" | "skipped" | "failed" | null;
}

export interface CreateInvoiceLinePayload {
  description: string;
  quantity: number;
  unitPriceMinor: number;
  vatRateBps?: number;
}

export interface CreateInvoiceDraftPayload {
  boundType: InvoiceBoundType;
  boundId: number;
  plan: "starter" | "pro" | "institution";
  durationDays?: number | null;
  licenseId?: number | null;
  buyerName?: string | null;
  buyerLegalName?: string | null;
  buyerAddress?: string | null;
  buyerCity?: string | null;
  buyerCountry?: string | null;
  buyerPib?: string | null;
  buyerVatId?: string | null;
  buyerRegistrationNo?: string | null;
  buyerEmail?: string | null;
  // Required unless `prefillFromUsage` is true.
  lines?: CreateInvoiceLinePayload[];
  dueDays?: number | null;
  supplyDate?: string | null;
  notes?: string | null;
  prefillFromUsage?: boolean;
}

/** Izmena nacrta — isti payload kao kreiranje (samo za status 'draft'). */
export type UpdateInvoiceDraftPayload = CreateInvoiceDraftPayload;

export interface MarkInvoicePaidPayload {
  paymentRef: string;
  paidAt?: string | null;
}

export interface VoidInvoicePayload {
  reason: string;
}

export interface InvoiceListParams {
  status?: InvoiceStatus;
  licenseId?: number;
  boundType?: InvoiceBoundType;
  boundId?: number;
  year?: number;
  search?: string;
}

export interface BillingUsageSnapshotDto {
  boundType: InvoiceBoundType;
  boundId: number;
  activeStudentCount: number;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
  periodStart: string;
  periodEnd: string;
}

export interface BillingUsageForecastDto {
  boundType: InvoiceBoundType;
  boundId: number;
  sampleSize: number;
  storageBytesPerDayTrend: number;
  daysUntilStorageQuotaExceeded: number | null;
}

export interface FacultyUsageRowDto {
  facultyId: number;
  facultyName: string;
  activeStudentCount: number;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
}

export interface UniversityUsageOverviewDto {
  universityId: number;
  universityName: string;
  activeStudentCount: number;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
  faculties: FacultyUsageRowDto[];
}

/** Mirrors `apps/api`'s `Domain/plan/planCatalog.ts` `PlanPrice`. */
export interface PlanPriceDto {
  amountMinor: number;
  currency: "RSD";
  period: "month";
}

/**
 * Faculty-manager "budget/cost" dashboard: current plan + its list price, storage usage vs.
 * quota, and license seats (subjects created vs. the license's seat limit). Faculty-scoped only
 * (`boundType` is always `"faculty"` here) — the caller's own faculty is resolved server-side.
 */
export interface BillingCostSummaryDto {
  boundType: InvoiceBoundType;
  boundId: number;
  plan: "starter" | "pro" | "institution";
  planPrice: PlanPriceDto;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
  seatsUsed: number;
  seatsQuota: number | null;
}
