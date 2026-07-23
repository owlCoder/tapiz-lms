import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  billingUsageParamSchema, createInvoiceDraftSchema, invoiceIdParamSchema, invoiceListQuerySchema,
  markInvoicePaidSchema, voidInvoiceSchema,
} from "../../schemas/billingSchemas";
import {
  billingAnalyticsResultSchema, invoiceActionResultSchema, invoiceListResultSchema, invoiceSchema, invoiceWithLinesSchema,
} from "./billingResponses";
import {
  billingUsageSnapshotSchema, billingUsageForecastSchema, billingUsageOverviewListSchema, billingCostSummarySchema,
} from "./billingUsageResponses";

/** All billing routes are `super_admin`-only — mirrors the legacy router's `r.use("*", authorize("super_admin"))`. */
const billingSecurity = { type: "bearer" as const, roles: ["super_admin" as const] };

/** Read-only usage snapshot: super_admin (any institution) or faculty_manager (own institution only, enforced in the handler). */
const billingUsageSecurity = { type: "bearer" as const, roles: ["faculty_manager" as const, "super_admin" as const] };

export const billingListContract = defineContract({
  operationId: "billingList",
  tags: ["billing"],
  method: "get",
  path: "/",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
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
  clientTargets: ["typescript", "android"],
  request: { body: createInvoiceDraftSchema, contentType: "application/json" },
  responses: {
    201: { json: invoiceActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Registered before `billingGetContract` — its `path: "/:id"` param uses `z.coerce.number().int().positive()`,
 * so the literal `"analytics"` segment would 400 if the param route matched first. Route array order
 * (not router matching magic) is what guarantees `/analytics` resolves here.
 */
export const billingAnalyticsContract = defineContract({
  operationId: "billingAnalytics",
  tags: ["billing"],
  method: "get",
  path: "/analytics",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: z.object({ months: z.coerce.number().int().min(1).max(36).optional() }) },
  responses: {
    200: { json: billingAnalyticsResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const billingUsageOverviewContract = defineContract({
  operationId: "billingUsageOverview",
  tags: ["billing"],
  method: "get",
  path: "/usage-overview",
  security: billingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: billingUsageOverviewListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Registered before `billingGetContract` — its `path: "/:id"` param uses `z.coerce.number().int().positive()`,
 * so the literal `"usage"` segment would 400 if the param route matched first (same precedent as `billingAnalyticsContract`).
 */
export const billingUsageContract = defineContract({
  operationId: "billingUsage",
  tags: ["billing"],
  method: "get",
  path: "/usage/:boundType/:boundId",
  security: billingUsageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: billingUsageParamSchema },
  responses: {
    200: { json: billingUsageSnapshotSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Registered before `billingGetContract` for the same literal-segment-vs-param-route reason as
 * `billingAnalyticsContract`/`billingUsageContract` above.
 */
export const billingUsageForecastContract = defineContract({
  operationId: "billingUsageForecast",
  tags: ["billing"],
  method: "get",
  path: "/usage/:boundType/:boundId/forecast",
  security: billingUsageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: billingUsageParamSchema },
  responses: {
    200: { json: billingUsageForecastSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Faculty-manager "budget/cost" dashboard: current plan + its list price, storage usage vs.
 * quota, and license seats — the caller's own faculty is resolved from `user.facultyId` in the
 * handler (same as `licenseActivate`), no `boundType`/`boundId` param needed. Registered before
 * `billingGetContract` for the same literal-segment-vs-param-route reason as the other literal
 * routes above.
 */
export const billingCostSummaryContract = defineContract({
  operationId: "billingCostSummary",
  tags: ["billing"],
  method: "get",
  path: "/cost-summary",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: billingCostSummarySchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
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
  clientTargets: ["typescript", "android"],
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
  clientTargets: ["typescript", "android"],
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
  clientTargets: ["typescript", "android"],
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
  clientTargets: ["typescript", "android"],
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
  clientTargets: ["typescript", "android"],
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
  clientTargets: ["typescript", "android"],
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
  // Stays typescript-only: the Android app downloads the PDF via a hand-written OkHttp call
  // (binary streaming with an Authorization header) rather than the generated Retrofit client.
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
    billingAnalyticsContract,
    billingUsageOverviewContract,
    billingUsageContract,
    billingUsageForecastContract,
    billingCostSummaryContract,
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
