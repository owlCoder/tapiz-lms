import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  attachmentIdParamSchema,
  createPostBodySchema,
  postAttachmentParamsSchema,
  postIdParamSchema,
  postListQuerySchema,
  schedulePostBodySchema,
  subjectIdParamSchema,
  updatePostBodySchema,
  votePollBodySchema,
} from "../../schemas/postSchemas";
import {
  postAttachmentDeleteResultSchema,
  postAttachmentDownloadUrlSchema,
  postAttachmentSchema,
  postDeleteResultSchema,
  postDetailSchema,
  postModelSchema,
  postPageSchema,
  pollVoteResultSchema,
} from "./postResponses";

export const postListBySubjectContract = defineContract({
  operationId: "postListBySubject",
  tags: ["posts"],
  method: "get",
  path: "/subject/:subjectId",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: subjectIdParamSchema, query: postListQuerySchema },
  responses: {
    200: { json: postPageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const postAttachmentDownloadContract = defineContract({
  operationId: "postAttachmentDownload",
  tags: ["posts"],
  method: "get",
  path: "/attachments/:attachmentId/download",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: attachmentIdParamSchema },
  responses: {
    200: { json: postAttachmentDownloadUrlSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const postGetByIdContract = defineContract({
  operationId: "postGetById",
  tags: ["posts"],
  method: "get",
  path: "/:id",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: postIdParamSchema },
  responses: {
    200: { json: postDetailSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const postCreateContract = defineContract({
  operationId: "postCreate",
  tags: ["posts"],
  method: "post",
  path: "/subject/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["posts"],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema, body: createPostBodySchema, contentType: "application/json" },
  responses: {
    201: { json: postModelSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const postUpdateContract = defineContract({
  operationId: "postUpdate",
  tags: ["posts"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: postIdParamSchema, body: updatePostBodySchema, contentType: "application/json" },
  responses: {
    200: { json: postModelSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const postScheduleContract = defineContract({
  operationId: "postSchedule",
  tags: ["posts"],
  method: "patch",
  path: "/:id/schedule",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["posts"],
  clientTargets: ["typescript"],
  request: { params: postIdParamSchema, body: schedulePostBodySchema, contentType: "application/json" },
  responses: {
    200: { json: postModelSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const postDeleteContract = defineContract({
  operationId: "postDelete",
  tags: ["posts"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: postIdParamSchema },
  responses: {
    200: { json: postDeleteResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Multipart file upload (`FormData` with a `file` field). `request.body` is intentionally
 * omitted — the legacy handler does manual `c.req.formData()` parsing with file-specific
 * checks (`checkUploadSize` BEFORE buffering via `arrayBuffer()`, `checkUploadMime`, and
 * `MessageCode.INVALID_MULTIPART`/`FILE_FIELD_REQUIRED` structured errors) that don't map onto
 * `parseFormBody`'s generic Zod-over-`c.req.parseBody()` validation (a `File` value, not a
 * plain field, plus the buffering-order requirement). Kept as manual parsing inside the
 * handler per the established convention for requests `ContractRequest`/`parseFormBody` can't
 * faithfully express; `contentType` is still declared for documentation/OpenAPI purposes.
 */
export const postUploadAttachmentContract = defineContract({
  operationId: "postUploadAttachment",
  tags: ["posts"],
  method: "post",
  path: "/:id/attachments",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: postIdParamSchema, contentType: "multipart/form-data" },
  responses: {
    201: { json: postAttachmentSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    413: { json: errorEnvelopeSchema },
    415: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const postVotePollContract = defineContract({
  operationId: "postVotePoll",
  tags: ["posts"],
  method: "post",
  path: "/:id/poll/vote",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: postIdParamSchema, body: votePollBodySchema, contentType: "application/json" },
  responses: {
    200: { json: pollVoteResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const postDeleteAttachmentContract = defineContract({
  operationId: "postDeleteAttachment",
  tags: ["posts"],
  method: "delete",
  path: "/:id/attachments/:attachmentId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: postAttachmentParamsSchema },
  responses: {
    200: { json: postAttachmentDeleteResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const postContractManifest = defineContractRouter({
  prefix: "/posts",
  routes: [
    postListBySubjectContract,
    postAttachmentDownloadContract,
    postGetByIdContract,
    postCreateContract,
    postUpdateContract,
    postScheduleContract,
    postDeleteContract,
    postUploadAttachmentContract,
    postDeleteAttachmentContract,
    postVotePollContract,
  ],
});
