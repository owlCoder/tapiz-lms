import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  activityAttachmentIdParamSchema,
  activityIdParamSchema,
  attachmentIdParamSchema,
  createPracticalBodySchema,
  subjectIdParamSchema,
  updatePracticalBodySchema,
} from "../../schemas/knowledge/practicalSchemas";
import {
  downloadUrlSchema,
  messageResultSchema,
  practicalActivityDetailSchema,
  practicalActivityModelSchema,
  practicalActivitySummaryListSchema,
} from "./knowledgeResponses";

const assistantSecurity = { type: "bearer" as const, roles: ["assistant" as const] };

/**
 * `GET /subject/:subjectId` and `GET /:activityId` are `authenticate`-only in the legacy router
 * (no `authorize(...)` call) — `getActivities`'s `visibleOnly` flag is computed from the role
 * inside the handler, but every authenticated role can call it. Preserves "any authenticated
 * role" exactly, same precedent as `knowledgeQuizDetail`/`material`/`institution` contracts.
 */
const anyAuthenticatedSecurity = {
  type: "bearer" as const,
  roles: ["student" as const, "assistant" as const, "faculty_manager" as const, "super_admin" as const],
};

export const practicalBySubjectContract = defineContract({
  operationId: "knowledgePracticalBySubject",
  tags: ["knowledge"],
  method: "get",
  path: "/subject/:subjectId",
  security: anyAuthenticatedSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema },
  responses: {
    200: { json: practicalActivitySummaryListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const practicalDetailContract = defineContract({
  operationId: "knowledgePracticalDetail",
  tags: ["knowledge"],
  method: "get",
  path: "/:activityId",
  security: anyAuthenticatedSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: activityIdParamSchema },
  responses: {
    200: { json: practicalActivityDetailSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const practicalCreateContract = defineContract({
  operationId: "knowledgePracticalCreate",
  tags: ["knowledge"],
  method: "post",
  path: "/subject/:subjectId",
  security: assistantSecurity,
  requiredFeatures: ["practical_activities"],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema, body: createPracticalBodySchema, contentType: "application/json" },
  responses: {
    201: { json: practicalActivityModelSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const practicalUpdateContract = defineContract({
  operationId: "knowledgePracticalUpdate",
  tags: ["knowledge"],
  method: "patch",
  path: "/:activityId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: activityIdParamSchema, body: updatePracticalBodySchema, contentType: "application/json" },
  responses: {
    200: { json: practicalActivityModelSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const practicalDeleteContract = defineContract({
  operationId: "knowledgePracticalDelete",
  tags: ["knowledge"],
  method: "delete",
  path: "/:activityId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: activityIdParamSchema },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const practicalAttachmentDeleteContract = defineContract({
  operationId: "knowledgePracticalAttachmentDelete",
  tags: ["knowledge"],
  method: "delete",
  path: "/:activityId/attachments/:attachmentId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: activityAttachmentIdParamSchema },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const practicalAttachmentDownloadContract = defineContract({
  operationId: "knowledgePracticalAttachmentDownload",
  tags: ["knowledge"],
  method: "get",
  path: "/attachments/:attachmentId/download",
  security: anyAuthenticatedSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: attachmentIdParamSchema },
  responses: {
    200: { json: downloadUrlSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Mounted at `/knowledge/practical`. Deliberately excludes (left on the legacy router):
 * - `POST /:activityId/attachments` — multipart file upload (`formData()` + MIME/size checks),
 *   no `respond()` descriptor models multipart *request* bodies with raw `File` handling safely.
 * Submission sub-routes (`/practical/:activityId/submissions`, `/my-submission`, `/submit`,
 * `/submission-files/...`, `/submissions/:submissionId/grade`) live in `submissionContracts.ts`
 * (legacy `practicalSubmissionRoutes.ts`, mounted via `r.route("/", createPracticalSubmissionRouter(...))`
 * inside `createPracticalRouter`).
 */
export const practicalContractManifest = defineContractRouter({
  prefix: "/knowledge/practical",
  routes: [
    practicalBySubjectContract,
    practicalDetailContract,
    practicalCreateContract,
    practicalUpdateContract,
    practicalDeleteContract,
    practicalAttachmentDeleteContract,
    practicalAttachmentDownloadContract,
  ],
});
