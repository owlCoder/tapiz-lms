import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  acquireLeaseSchema,
  createDocumentSchema,
  documentIdParamSchema,
  documentShareParamSchema,
  duplicateDocumentSchema,
  moveDocumentSchema,
  refreshLeaseSchema,
  releaseLeaseSchema,
  shareDocumentSchema,
  subjectIdParamSchema,
  updateDocumentSchema,
} from "../../schemas/documentSchemas";
import {
  documentLeaseSchema,
  documentSchema,
  documentShareListSchema,
  documentTreeSchema,
  okResultSchema,
  realtimeTokenSchema,
  sharedUnseenCountSchema,
} from "./documentsResponses";

// --- shared badge (static paths before :id) ---

export const documentUnseenCountContract = defineContract({
  operationId: "documentUnseenCount",
  tags: ["documents"],
  method: "get",
  path: "/shared/unseen-count",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: sharedUnseenCountSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentMarkSharesSeenContract = defineContract({
  operationId: "documentMarkSharesSeen",
  tags: ["documents"],
  method: "post",
  path: "/shared/seen",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: okResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentTreeContract = defineContract({
  operationId: "documentTree",
  tags: ["documents"],
  method: "get",
  path: "/subject/:subjectId/tree",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript", "android"],
  request: { params: subjectIdParamSchema },
  responses: {
    200: { json: documentTreeSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentCreateContract = defineContract({
  operationId: "documentCreate",
  tags: ["documents"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { body: createDocumentSchema, contentType: "application/json" },
  responses: {
    201: { json: documentSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentGetByIdContract = defineContract({
  operationId: "documentGetById",
  tags: ["documents"],
  method: "get",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema },
  responses: {
    200: { json: documentSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentUpdateContract = defineContract({
  operationId: "documentUpdate",
  tags: ["documents"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  // Android-excluded (codegen limitation, not a behavior change): the request body's `content`
  // field (`tiptapDoc` in documentSchemas.ts) is `.passthrough()` (intentional — Tiptap JSON docs
  // carry arbitrary node-specific keys) combined with a literal-typed `type: "doc"` field, which
  // the OpenAPI/Kotlin generator treats like a nested enum. Same "additionalProperties + nested
  // enum" combination that breaks Kotlin codegen as attendanceManualAdd (see attendanceContracts.ts)
  // — it emits a malformed double `HashMap<...>()()` superclass that fails to compile. Android
  // still calls this route via the hand-written TapizApi.renameDocument(); wiring it to a
  // generated client is blocked until this is revisited.
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema, body: updateDocumentSchema, contentType: "application/json" },
  responses: {
    200: { json: documentSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentDeleteContract = defineContract({
  operationId: "documentDelete",
  tags: ["documents"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript", "android"],
  request: { params: documentIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentDuplicateContract = defineContract({
  operationId: "documentDuplicate",
  tags: ["documents"],
  method: "post",
  path: "/:id/duplicate",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema, body: duplicateDocumentSchema, contentType: "application/json" },
  responses: {
    201: { json: documentSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentMoveContract = defineContract({
  operationId: "documentMove",
  tags: ["documents"],
  method: "post",
  path: "/:id/move",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema, body: moveDocumentSchema, contentType: "application/json" },
  responses: {
    200: { json: documentSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// --- lease ---

export const documentAcquireLeaseContract = defineContract({
  operationId: "documentAcquireLease",
  tags: ["documents"],
  method: "post",
  path: "/:id/lease",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema, body: acquireLeaseSchema, contentType: "application/json" },
  responses: {
    200: { json: documentLeaseSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentRefreshLeaseContract = defineContract({
  operationId: "documentRefreshLease",
  tags: ["documents"],
  method: "patch",
  path: "/:id/lease",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema, body: refreshLeaseSchema, contentType: "application/json" },
  responses: {
    200: { json: documentLeaseSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentReleaseLeaseContract = defineContract({
  operationId: "documentReleaseLease",
  tags: ["documents"],
  method: "delete",
  path: "/:id/lease",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema, body: releaseLeaseSchema, contentType: "application/json" },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Issues an Ably token scoped to this document's presence channel.
 *
 * Read access is enough: everyone who may open the document may see who else is in it, including
 * view-only collaborators. Editing is still gated by the lease.
 */
export const documentRealtimeTokenContract = defineContract({
  operationId: "documentRealtimeToken",
  tags: ["documents"],
  method: "post",
  path: "/:id/realtime-token",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema },
  responses: {
    200: { json: realtimeTokenSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// --- shares ---

export const documentGetSharesContract = defineContract({
  operationId: "documentGetShares",
  tags: ["documents"],
  method: "get",
  path: "/:id/shares",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema },
  responses: {
    200: { json: documentShareListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentShareContract = defineContract({
  operationId: "documentShare",
  tags: ["documents"],
  method: "post",
  path: "/:id/shares",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema, body: shareDocumentSchema, contentType: "application/json" },
  responses: {
    201: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentUnshareContract = defineContract({
  operationId: "documentUnshare",
  tags: ["documents"],
  method: "delete",
  path: "/:id/shares/:assistantId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentShareParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Binary `.tapizdoc` download - the document plus every image it uses, as one portable ZIP.
 *
 * `typescript`-only: the archive exists so a document can move between accounts and installations
 * from the web editor. The Android app neither exports nor imports, and would only bloat its
 * generated client with a binary operation it never calls.
 */
export const documentExportArchiveContract = defineContract({
  operationId: "documentExportArchive",
  tags: ["documents"],
  method: "get",
  path: "/:id/archive",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["documents"],
  clientTargets: ["typescript"],
  request: { params: documentIdParamSchema },
  responses: {
    200: { binary: true, contentType: "application/zip" },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const documentsContractManifest = defineContractRouter({
  prefix: "/documents",
  routes: [
    documentExportArchiveContract,
    documentUnseenCountContract,
    documentMarkSharesSeenContract,
    documentTreeContract,
    documentCreateContract,
    documentGetByIdContract,
    documentUpdateContract,
    documentDeleteContract,
    documentDuplicateContract,
    documentMoveContract,
    documentAcquireLeaseContract,
    documentRefreshLeaseContract,
    documentReleaseLeaseContract,
    documentRealtimeTokenContract,
    documentGetSharesContract,
    documentShareContract,
    documentUnshareContract,
  ],
});
