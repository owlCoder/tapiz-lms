import { z } from "zod";
import { INVOICE_STATUSES } from "../../../Domain/models/Invoice";

export const invoiceIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

export const billingUsageParamSchema = z.object({
  boundType: z.enum(["faculty", "university"]),
  boundId: z.coerce.number().int().positive(),
});

export const invoiceListQuerySchema = z.object({
  status: z.enum(INVOICE_STATUSES).optional(),
  licenseId: z.coerce.number().int().positive().optional(),
  boundType: z.enum(["faculty", "university"]).optional(),
  boundId: z.coerce.number().int().positive().optional(),
  year: z.coerce.number().int().min(2000).max(9999).optional(),
  search: z.string().trim().min(1).max(120).optional(),
});

const invoiceLineSchema = z.object({
  description: z.string().trim().min(1).max(500),
  quantity: z.number().int().positive(),
  // novac u minor jedinicama (para)
  unitPriceMinor: z.number().int().nonnegative(),
  vatRateBps: z.number().int().min(0).max(10000).optional(),
});

export const createInvoiceDraftSchema = z.object({
  boundType: z.enum(["faculty", "university"]),
  boundId: z.number().int().positive(),
  plan: z.enum(["starter", "pro", "institution"]),
  durationDays: z.number().int().positive().max(3650).nullable().optional(),
  licenseId: z.number().int().positive().nullable().optional(),
  buyerName: z.string().trim().max(200).nullable().optional(),
  buyerLegalName: z.string().trim().max(200).nullable().optional(),
  buyerAddress: z.string().trim().max(300).nullable().optional(),
  buyerCity: z.string().trim().max(100).nullable().optional(),
  buyerCountry: z.string().trim().max(100).nullable().optional(),
  buyerPib: z.string().trim().regex(/^\d+$/, "PIB sme sadržati samo cifre").max(16).nullable().optional(),
  buyerVatId: z.string().trim().max(24).nullable().optional(),
  buyerRegistrationNo: z.string().trim().max(32).nullable().optional(),
  buyerEmail: z.string().email().nullable().optional(),
  // Required unless `prefillFromUsage` is true, in which case the service populates it instead.
  lines: z.array(invoiceLineSchema).default([]),
  dueDays: z.number().int().positive().max(365).nullable().optional(),
  supplyDate: z.string().date().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  prefillFromUsage: z.boolean().optional(),
}).refine((v) => v.prefillFromUsage || v.lines.length > 0, {
  message: "lines must have at least one item unless prefillFromUsage is true",
  path: ["lines"],
});

export const markInvoicePaidSchema = z.object({
  paymentRef: z.string().trim().min(1).max(140),
  paidAt: z.string().datetime().nullable().optional(),
});

export const voidInvoiceSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});
