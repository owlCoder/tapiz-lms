import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  attachmentIdParamSchema,
  createMaterialBodySchema,
  createMaterialPublicTokenBodySchema,
  materialIdParamSchema,
  materialListQuerySchema,
  materialPublicTokenParamSchema,
  reorderMaterialsBodySchema,
  scheduleMaterialBodySchema,
  subjectIdParamSchema,
  updateMaterialBodySchema,
} from "../../schemas/materialSchemas";
import {
  materialDetailSchema,
  materialDownloadUrlSchema,
  materialMessageSchema,
  materialPageSchema,
  materialPublicTokenOrNullSchema,
  materialPublicTokenSchema,
  materialSchema,
  materialSummaryListSchema,
  publicMaterialSchema,
} from "./materialResponses";

/**
 * Any authenticated role (student/assistant/faculty_manager/super_admin) can reach these reads —
 * the legacy router only applies `authenticate` (no `authorize(...)`), same precedent as
 * `license`/`institution`/`post`/`oauth` contracts that mirror "authenticate-only" with the full
 * role list instead of inventing a 5th `ContractSecurity` variant. Inlined per-contract (not a
 * shared const) to match the existing convention in those domains and avoid TS inferring a
 * `readonly` tuple that doesn't satisfy `ContractSecurity`'s mutable `UserRole[]`.
 */

export const materialGetBySubjectGroupedContract = defineContract({
  operationId: "materialGetBySubjectGrouped",
  tags: ["materials"],
  method: "get",
  path: "/subject/:subjectId/grouped",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: subjectIdParamSchema },
  responses: {
    200: { json: materialSummaryListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialGetBySubjectContract = defineContract({
  operationId: "materialGetBySubject",
  tags: ["materials"],
  method: "get",
  path: "/subject/:subjectId",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema, query: materialListQuerySchema },
  responses: {
    200: { json: materialPageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Returns a signed/storage download URL as JSON (`{ url }`), not the file bytes itself — the
 * actual byte transfer happens client-side against that URL. This is a plain JSON contract, not
 * a `binary`/`stream` descriptor (those are for routes that pipe file bytes through this server,
 * which this route does not do). Real Android consumer: `TapizApi.kt:126`.
 */
export const materialGetAttachmentDownloadUrlContract = defineContract({
  operationId: "materialGetAttachmentDownloadUrl",
  tags: ["materials"],
  method: "get",
  path: "/attachments/:attachmentId/download",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: attachmentIdParamSchema },
  responses: {
    200: { json: materialDownloadUrlSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialGetByIdContract = defineContract({
  operationId: "materialGetById",
  tags: ["materials"],
  method: "get",
  path: "/:id",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: materialIdParamSchema },
  responses: {
    200: { json: materialDetailSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialCreateContract = defineContract({
  operationId: "materialCreate",
  tags: ["materials"],
  method: "post",
  path: "/subject/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["materials"],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema, body: createMaterialBodySchema, contentType: "application/json" },
  responses: {
    201: { json: materialSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialUpdateContract = defineContract({
  operationId: "materialUpdate",
  tags: ["materials"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: materialIdParamSchema, body: updateMaterialBodySchema, contentType: "application/json" },
  responses: {
    200: { json: materialSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialReorderContract = defineContract({
  operationId: "materialReorder",
  tags: ["materials"],
  method: "post",
  path: "/reorder",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: reorderMaterialsBodySchema, contentType: "application/json" },
  responses: {
    200: { json: materialMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialScheduleContract = defineContract({
  operationId: "materialSchedule",
  tags: ["materials"],
  method: "patch",
  path: "/:id/schedule",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["materials"],
  clientTargets: ["typescript"],
  request: { params: materialIdParamSchema, body: scheduleMaterialBodySchema, contentType: "application/json" },
  responses: {
    200: { json: materialSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialDeleteContract = defineContract({
  operationId: "materialDelete",
  tags: ["materials"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: materialIdParamSchema },
  responses: {
    200: { json: materialMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialDeleteAttachmentContract = defineContract({
  operationId: "materialDeleteAttachment",
  tags: ["materials"],
  method: "delete",
  path: "/:id/attachments/:attachmentId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: materialIdParamSchema.merge(attachmentIdParamSchema) },
  responses: {
    200: { json: materialMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialCreatePublicTokenContract = defineContract({
  operationId: "materialCreatePublicToken",
  tags: ["materials"],
  method: "post",
  path: "/:id/public-token",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: materialIdParamSchema, body: createMaterialPublicTokenBodySchema, contentType: "application/json" },
  responses: {
    201: { json: materialPublicTokenSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialGetPublicTokenContract = defineContract({
  operationId: "materialGetPublicToken",
  tags: ["materials"],
  method: "get",
  path: "/:id/public-token",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: materialIdParamSchema },
  responses: {
    200: { json: materialPublicTokenOrNullSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialRevokePublicTokenContract = defineContract({
  operationId: "materialRevokePublicToken",
  tags: ["materials"],
  method: "delete",
  path: "/:id/public-token",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: materialIdParamSchema },
  responses: {
    200: { json: materialMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Streams a ZIP of every (student-visible, for students) material attachment of the subject.
 * Bytes go through this server (storage → zip in memory → response), hence `binary`.
 */
export const materialDownloadArchiveContract = defineContract({
  operationId: "materialDownloadArchive",
  tags: ["materials"],
  method: "get",
  path: "/subject/:subjectId/archive",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema },
  responses: {
    200: { binary: true, contentType: "application/zip" },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const materialContractManifest = defineContractRouter({
  prefix: "/materials",
  routes: [
    materialGetBySubjectGroupedContract,
    materialDownloadArchiveContract,
    materialGetBySubjectContract,
    materialGetAttachmentDownloadUrlContract,
    materialGetByIdContract,
    materialCreateContract,
    materialUpdateContract,
    materialReorderContract,
    materialScheduleContract,
    materialDeleteContract,
    materialDeleteAttachmentContract,
    materialCreatePublicTokenContract,
    materialGetPublicTokenContract,
    materialRevokePublicTokenContract,
  ],
});

/**
 * Public (unauthenticated) read of a shared material via opaque token. `getPublicMaterial`
 * is plain JSON.
 */
export const publicMaterialGetContract = defineContract({
  operationId: "publicMaterialGet",
  tags: ["materials"],
  method: "get",
  path: "/:token",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: materialPublicTokenParamSchema },
  responses: {
    200: { json: publicMaterialSchema },
    400: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Streams raw attachment bytes with caller-controlled `Content-Disposition`/`Content-Length`
 * (computed per-request from the storage provider's `DownloadResult`) — carried via `respond()`'s
 * `BinaryResponsePayload` descriptor rather than the contract, since these vary per file.
 */
export const publicMaterialDownloadContract = defineContract({
  operationId: "publicMaterialDownload",
  tags: ["materials"],
  method: "get",
  path: "/:token/attachments/:attachmentId/download",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: materialPublicTokenParamSchema.merge(attachmentIdParamSchema) },
  responses: {
    200: { binary: true },
    304: { empty: true },
    400: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const publicMaterialContractManifest = defineContractRouter({
  prefix: "/public/materials",
  routes: [publicMaterialGetContract, publicMaterialDownloadContract],
});
