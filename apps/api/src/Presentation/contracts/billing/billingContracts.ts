import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  createInvoiceDraftSchema, invoiceIdParamSchema, invoiceListQuerySchema,
  markInvoicePaidSchema, voidInvoiceSchema,
} from "../../schemas/billingSchemas";
import { invoiceActionResultSchema, invoiceListResultSchema, invoiceSchema, invoiceWithLinesSchema } from "./billingResponses";

/** All billing routes are `super_admin`-only — mirrors the legacy router's `r.use("*", authorize("super_admin"))`. */
const billingSecurity = { type: "bearer" as const, roles: ["super_admin" as const] };

export const billingListContract = defineContract({
  operationId: "billingList",
  tags: ["billing"],
  method: "get",
  path: "/",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { query: invoiceListQuerySchema },
  responses: {
    200: { json: invoiceListResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const billingCreateDraftContract = defineContract({
  operationId: "billingCreateDraft",
  tags: ["billing"],
  method: "post",
  path: "/",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createInvoiceDraftSchema, contentType: "application/json" },
  responses: {
    201: { json: invoiceActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const billingGetContract = defineContract({
  operationId: "billingGet",
  tags: ["billing"],
  method: "get",
  path: "/:id",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: invoiceIdParamSchema },
  responses: {
    200: { json: invoiceWithLinesSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const billingUpdateDraftContract = defineContract({
  operationId: "billingUpdateDraft",
  tags: ["billing"],
  method: "put",
  path: "/:id",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: invoiceIdParamSchema, body: createInvoiceDraftSchema, contentType: "application/json" },
  responses: {
    200: { json: invoiceActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const billingIssueContract = defineContract({
  operationId: "billingIssue",
  tags: ["billing"],
  method: "post",
  path: "/:id/issue",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: invoiceIdParamSchema },
  responses: {
    200: { json: invoiceActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const billingMarkPaidContract = defineContract({
  operationId: "billingMarkPaid",
  tags: ["billing"],
  method: "post",
  path: "/:id/mark-paid",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: invoiceIdParamSchema, body: markInvoicePaidSchema, contentType: "application/json" },
  responses: {
    200: { json: invoiceActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const billingVoidContract = defineContract({
  operationId: "billingVoid",
  tags: ["billing"],
  method: "post",
  path: "/:id/void",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: invoiceIdParamSchema, body: voidInvoiceSchema, contentType: "application/json" },
  responses: {
    200: { json: invoiceActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const billingRegeneratePdfContract = defineContract({
  operationId: "billingRegeneratePdf",
  tags: ["billing"],
  method: "post",
  path: "/:id/regenerate-pdf",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: invoiceIdParamSchema },
  responses: {
    200: { json: invoiceSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Streams the already-issued invoice's PDF (re-rendered on demand from the immutable snapshot —
 * `InvoiceService.getPdfForDownload`). Pure GET, no signature/webhook semantics, no request body
 * to protect — safe for the standard contract/`respond()` binary descriptor. `Content-Disposition`
 * is set by the handler itself (not modeled in the contract response, same as `Cache-Control`)
 * since `respond()`'s binary branch only manages `Content-Type`.
 */
export const billingPdfContract = defineContract({
  operationId: "billingPdf",
  tags: ["billing"],
  method: "get",
  path: "/:id/pdf",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: invoiceIdParamSchema },
  responses: {
    200: { binary: true, contentType: "application/pdf" },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const billingContractManifest = defineContractRouter({
  prefix: "/admin/billing",
  routes: [
    billingListContract,
    billingCreateDraftContract,
    billingGetContract,
    billingUpdateDraftContract,
    billingIssueContract,
    billingMarkPaidContract,
    billingVoidContract,
    billingRegeneratePdfContract,
    billingPdfContract,
  ],
});

// Re-exported for `respond()` payload typing in `billingRoutes.ts` (avoids importing `z` there too).
export type InvoiceIdParam = z.infer<typeof invoiceIdParamSchema>;
