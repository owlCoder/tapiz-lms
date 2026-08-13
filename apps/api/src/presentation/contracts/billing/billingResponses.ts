import { z } from "zod";
import { INVOICE_STATUSES } from "../../../Domain/models/Invoice";

const invoiceStatusSchema = z.enum(INVOICE_STATUSES);
const invoiceBoundTypeSchema = z.enum(["faculty", "university"]);

/** Mirrors `Domain/models/Invoice.ts`'s `InvoiceLine`. */
const invoiceLineSchema = z.object({
  id: z.int(),
  invoiceId: z.int(),
  description: z.string(),
  quantity: z.int(),
  unitPriceMinor: z.int(),
  lineSubtotalMinor: z.int(),
  vatRateBps: z.int(),
  lineVatMinor: z.int(),
  lineTotalMinor: z.int(),
  sortOrder: z.int(),
});

/** Mirrors `Domain/models/Invoice.ts`'s `SellerSnapshot`. */
const sellerSnapshotSchema = z.object({
  name: z.string(),
  legalName: z.string(),
  address: z.string(),
  city: z.string(),
  country: z.string(),
  pib: z.string(),
  vatId: z.string().nullable(),
  registrationNo: z.string().nullable(),
  email: z.string().nullable(),
  bankAccount: z.string(),
  paymentModel: z.string().nullable(),
});

/**
 * Mirrors `Domain/models/Invoice.ts`'s `Invoice` exactly — including the leaky-but-pre-existing
 * `sellerSnapshot`/`pdfStorageKey` internals, since the legacy handler already returned this full
 * row via `c.json(result.value)` (same precedent as Phase 12 `student`'s intentional non-narrowing).
 * All money fields stay integer minor units (para) — `z.int()`, never `z.number()`.
 */
export const invoiceSchema = z.object({
  id: z.int(),
  number: z.string().nullable(),
  status: invoiceStatusSchema,
  licenseId: z.int().nullable(),
  boundType: invoiceBoundTypeSchema.nullable(),
  boundId: z.int().nullable(),
  plan: z.string().nullable(),
  durationDays: z.int().nullable(),

  buyerName: z.string().nullable(),
  buyerLegalName: z.string().nullable(),
  buyerAddress: z.string().nullable(),
  buyerCity: z.string().nullable(),
  buyerCountry: z.string().nullable(),
  buyerPib: z.string().nullable(),
  buyerVatId: z.string().nullable(),
  buyerRegistrationNo: z.string().nullable(),
  buyerEmail: z.string().nullable(),

  sellerSnapshot: sellerSnapshotSchema.nullable(),

  currency: z.string(),
  subtotalMinor: z.int(),
  vatRateBps: z.int(),
  vatMinor: z.int(),
  totalMinor: z.int(),

  issueDate: z.string().nullable(),
  supplyDate: z.string().nullable(),
  dueDate: z.string().nullable(),

  pdfStorageKey: z.string().nullable(),
  paidAt: z.string().nullable(),
  paymentRef: z.string().nullable(),

  voidReason: z.string().nullable(),
  voidedAt: z.string().nullable(),
  creditNoteOfId: z.int().nullable(),

  notes: z.string().nullable(),
  issuedBy: z.int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Mirrors `Domain/models/Invoice.ts`'s `InvoiceWithLines`. */
export const invoiceWithLinesSchema = invoiceSchema.extend({
  lines: z.array(invoiceLineSchema),
});

/** Mirrors `invoiceListQuerySchema`'s output (`presentation/schemas/billing/billingSchemas.ts`) — list route returns bare `Invoice[]`, no lines. */
export const invoiceListResultSchema = z.array(invoiceSchema);

/** Mirrors `Domain/dto/billing/invoiceDtos.ts`'s `InvoiceActionResultDto`. */
export const invoiceActionResultSchema = z.object({
  invoice: invoiceSchema,
  message: z.string(),
  licenseResult: z.enum(["applied", "skipped", "failed"]).nullable().optional(),
});

/** Mirrors `Domain/dto/billing/billingAnalyticsDtos.ts`. All money/count fields are `z.int()` — never `z.record`. */
const monthlyRevenueBucketSchema = z.object({
  month: z.string(),
  paidTotalMinor: z.int(),
  paidCount: z.int(),
  issuedTotalMinor: z.int(),
  issuedCount: z.int(),
});

const planBreakdownSchema = z.object({
  plan: z.string().nullable(),
  paidTotalMinor: z.int(),
  paidCount: z.int(),
});

const boundTypeBreakdownSchema = z.object({
  boundType: invoiceBoundTypeSchema.nullable(),
  paidTotalMinor: z.int(),
  paidCount: z.int(),
});

const recentPaidInvoiceSchema = z.object({
  id: z.int(),
  number: z.string().nullable(),
  buyerName: z.string().nullable(),
  plan: z.string().nullable(),
  boundType: invoiceBoundTypeSchema.nullable(),
  totalMinor: z.int(),
  currency: z.string(),
  paidAt: z.string(),
});

export const billingAnalyticsResultSchema = z.object({
  currency: z.string(),
  months: z.array(monthlyRevenueBucketSchema),
  byPlan: z.array(planBreakdownSchema),
  byBoundType: z.array(boundTypeBreakdownSchema),
  kpis: z.object({
    currentMonthPaidMinor: z.int(),
    previousMonthPaidMinor: z.int(),
    momGrowthBps: z.int().nullable(),
    ytdPaidTotalMinor: z.int(),
    ytdPaidCount: z.int(),
    outstandingTotalMinor: z.int(),
    outstandingCount: z.int(),
    overdueTotalMinor: z.int(),
    allTimePaidTotalMinor: z.int(),
  }),
  recentPaid: z.array(recentPaidInvoiceSchema),
});
