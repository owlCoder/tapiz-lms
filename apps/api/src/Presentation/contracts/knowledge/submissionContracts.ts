import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  activityFileIdParamSchema,
  activityIdParamSchema,
  fileIdParamSchema,
  gradeSubmissionBodySchema,
  submissionIdParamSchema,
} from "../../schemas/knowledge/practicalSchemas";
import {
  downloadUrlSchema,
  duplicateGroupListSchema,
  gradingQueueSchema,
  messageResultSchema,
  mySubmissionOrNullSchema,
  submissionListSchema,
} from "./knowledgeResponses";

const assistantSecurity = { type: "bearer" as const, roles: ["assistant" as const] };
const studentSecurity = { type: "bearer" as const, roles: ["student" as const] };

/**
 * `GET /submission-files/:fileId/download` is `authenticate`-only in the legacy router (no
 * `authorize(...)`) — `getSubmissionFileDownloadUrl` itself enforces ownership/role via the
 * `requesterRole` it's passed, returning a `Result` error if unauthorized. Preserves "any
 * authenticated role may attempt it, service enforces the real check" exactly.
 */
const anyAuthenticatedSecurity = {
  type: "bearer" as const,
  roles: ["student" as const, "assistant" as const, "faculty_manager" as const, "super_admin" as const],
};

export const submissionsListContract = defineContract({
  operationId: "knowledgeSubmissionsList",
  tags: ["knowledge"],
  method: "get",
  path: "/:activityId/submissions",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: activityIdParamSchema },
  responses: {
    200: { json: submissionListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Assistant-facing cross-subject grading queue: every ungraded practical submission across all
 * activities the assistant owns, sorted by submission date (oldest/most-urgent first). Client
 * sorts further by `deadline` if it wants deadline-first ordering — `deadline` (activity's
 * `uploadsCloseAt`) is nullable since not every activity sets a close date.
 */
export const gradingQueueContract = defineContract({
  operationId: "knowledgeGradingQueue",
  tags: ["knowledge"],
  method: "get",
  path: "/grading-queue",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: gradingQueueSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const mySubmissionContract = defineContract({
  operationId: "knowledgeMySubmission",
  tags: ["knowledge"],
  method: "get",
  path: "/:activityId/my-submission",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: activityIdParamSchema },
  responses: {
    200: { json: mySubmissionOrNullSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const submissionFileDeleteContract = defineContract({
  operationId: "knowledgeSubmissionFileDelete",
  tags: ["knowledge"],
  method: "delete",
  path: "/:activityId/submit/:fileId",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: activityFileIdParamSchema },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const submissionFileDownloadContract = defineContract({
  operationId: "knowledgeSubmissionFileDownload",
  tags: ["knowledge"],
  method: "get",
  path: "/submission-files/:fileId/download",
  security: anyAuthenticatedSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: fileIdParamSchema },
  responses: {
    200: { json: downloadUrlSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** AntiCheat: exact-hash duplicate groups within one activity's submissions — assistant/owner-only, never exposed to students. */
export const duplicateGroupsContract = defineContract({
  operationId: "knowledgeDuplicateGroups",
  tags: ["knowledge"],
  method: "get",
  path: "/:activityId/duplicates",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: activityIdParamSchema },
  responses: {
    200: { json: duplicateGroupListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const submissionGradeContract = defineContract({
  operationId: "knowledgeSubmissionGrade",
  tags: ["knowledge"],
  method: "patch",
  path: "/submissions/:submissionId/grade",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: submissionIdParamSchema, body: gradeSubmissionBodySchema, contentType: "application/json" },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Mounted at `/knowledge/practical` (legacy `createPracticalSubmissionRouter` is mounted at
 * `r.route("/", ...)` inside `createPracticalRouter`, i.e. the *same* path prefix as the
 * practical-activity routes — both manifests share the `/knowledge/practical` prefix and are
 * mounted on the same Hono router instance, exactly like the legacy nesting).
 *
 * Deliberately excludes (left on the legacy router):
 * - `POST /:activityId/submit` — multipart file upload (`formData()` + MIME/size checks), same
 *   reasoning as the practical-activity attachment upload route.
 */
export const submissionContractManifest = defineContractRouter({
  prefix: "/knowledge/practical",
  routes: [
    submissionsListContract,
    gradingQueueContract,
    mySubmissionContract,
    submissionFileDeleteContract,
    submissionFileDownloadContract,
    submissionGradeContract,
    duplicateGroupsContract,
  ],
});
