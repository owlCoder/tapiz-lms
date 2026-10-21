import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  attachmentIdParamSchema,
  createPostBodySchema,
  createPostTemplateBodySchema,
  postAttachmentParamsSchema,
  postIdParamSchema,
  postListQuerySchema,
  postTemplateIdParamSchema,
  schedulePostBodySchema,
  subjectIdParamSchema,
  updatePostBodySchema,
  updatePostTemplateBodySchema,
  votePollBodySchema,
} from "../../schemas/post/postSchemas";
import {
  postAttachmentDeleteResultSchema,
  postAttachmentDownloadUrlSchema,
  postAttachmentSchema,
  postDeleteResultSchema,
  postDetailSchema,
  postModelSchema,
  postPageSchema,
  postTemplateDeleteResultSchema,
  postTemplateListSchema,
  postTemplateSchema,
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
  responses: withErrors({
    200: { json: postPageSchema },
  }, [400, 401, 403, 500]),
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
  responses: withErrors({
    200: { json: postAttachmentDownloadUrlSchema },
  }, [401, 403, 404, 500]),
});

export const postGetByIdContract = defineContract({
  operationId: "postGetById",
  tags: ["posts"],
  method: "get",
  path: "/:id",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: postIdParamSchema },
  responses: withErrors({
    200: { json: postDetailSchema },
  }, [401, 403, 404, 500]),
});

export const postCreateContract = defineContract({
  operationId: "postCreate",
  tags: ["posts"],
  method: "post",
  path: "/subject/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["posts"],
  clientTargets: ["typescript", "android"],
  request: { params: subjectIdParamSchema, body: createPostBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: postModelSchema },
  }, [400, 401, 403, 404, 500]),
});

export const postUpdateContract = defineContract({
  operationId: "postUpdate",
  tags: ["posts"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: postIdParamSchema, body: updatePostBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: postModelSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: postModelSchema },
  }, [400, 401, 403, 404, 500]),
});

export const postDeleteContract = defineContract({
  operationId: "postDelete",
  tags: ["posts"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: postIdParamSchema },
  responses: withErrors({
    200: { json: postDeleteResultSchema },
  }, [401, 403, 404, 500]),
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
  responses: withErrors({
    201: { json: postAttachmentSchema },
  }, [400, 401, 403, 404, 413, 415, 500]),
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
  responses: withErrors({
    200: { json: pollVoteResultSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: postAttachmentDeleteResultSchema },
  }, [401, 403, 404, 500]),
});

// ── Post templates (#82) ─────────────────────────────────────────────────────
// Reusable per-assistant post skeletons. Not to be confused with `drafts`, which autosaves one
// in-progress edit of a specific post.

export const postTemplateListContract = defineContract({
  operationId: "postTemplateList",
  tags: ["posts"],
  method: "get",
  path: "/templates",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({
    200: { json: postTemplateListSchema },
  }, [401, 403, 500]),
});

export const postTemplateCreateContract = defineContract({
  operationId: "postTemplateCreate",
  tags: ["posts"],
  method: "post",
  path: "/templates",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createPostTemplateBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: postTemplateSchema },
  }, [400, 401, 403, 500]),
});

export const postTemplateUpdateContract = defineContract({
  operationId: "postTemplateUpdate",
  tags: ["posts"],
  method: "patch",
  path: "/templates/:templateId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updatePostTemplateBodySchema, contentType: "application/json", params: postTemplateIdParamSchema },
  responses: withErrors({
    200: { json: postTemplateSchema },
  }, [400, 401, 403, 404, 500]),
});

export const postTemplateDeleteContract = defineContract({
  operationId: "postTemplateDelete",
  tags: ["posts"],
  method: "delete",
  path: "/templates/:templateId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: postTemplateIdParamSchema },
  responses: withErrors({
    200: { json: postTemplateDeleteResultSchema },
  }, [401, 403, 404, 500]),
});

export const postContractManifest = defineContractRouter({
  prefix: "/posts",
  routes: [
    postListBySubjectContract,
    postAttachmentDownloadContract,
    // Template routes must precede `postGetByIdContract` (`GET /:id`) and the other `/:id` routes:
    // mountContractRouter registers in manifest order, so a later literal `/templates` would be
    // shadowed by the earlier param route and parse as id="templates".
    postTemplateListContract,
    postTemplateCreateContract,
    postTemplateUpdateContract,
    postTemplateDeleteContract,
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
