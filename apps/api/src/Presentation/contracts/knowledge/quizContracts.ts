import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  createQuizBodySchema,
  quizIdParamSchema,
  quizTeamWindowParamSchema,
  setQuizTeamWindowBodySchema,
  updateQuizBodySchema,
} from "../../schemas/knowledge/quizSchemas";
import { subjectIdParamSchema } from "../../schemas/knowledge/bankSchemas";
import {
  messageResultSchema,
  questionStatsSchema,
  quizDetailSchema,
  quizModelSchema,
  quizResultsSummarySchema,
  quizTeamWindowListSchema,
  quizTeamWindowSchema,
  effectiveQuizWindowSchema,
  syncGradesResultSchema,
} from "./knowledgeResponses";

const assistantSecurity = { type: "bearer" as const, roles: ["assistant" as const] };

/**
 * `GET /subject/:subjectId` and `GET /:quizId` are `authenticate`-only in the legacy router
 * (no `authorize(...)` call) — the handler itself role-branches (student gets a filtered/paged
 * view, everyone else gets `getQuizzesPaged`/`getQuizDetail` as-is). Listing every `UserRole`
 * here preserves that "any authenticated role" behavior exactly, matching the established
 * precedent for authenticate-only routes elsewhere (`material`/`institution`/`oauth` contracts).
 */
const anyAuthenticatedSecurity = {
  type: "bearer" as const,
  roles: ["student" as const, "assistant" as const, "faculty_manager" as const, "super_admin" as const],
};

// NOTE: `GET /subject/:subjectId` is NOT migrated here — see practicalContracts.ts-style comment
// in quizRoutes.ts; it is left on the legacy router because its response shape branches between
// a hand-rolled paged-and-filtered shape (student) and `quizService.getQuizzesPaged`'s shape
// (everyone else), which the contract's single-status `json` descriptor cannot express without
// risking a subtle shape mismatch. See migration report for details.

export const quizDetailContract = defineContract({
  operationId: "knowledgeQuizDetail",
  tags: ["knowledge"],
  method: "get",
  path: "/:quizId",
  security: anyAuthenticatedSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizIdParamSchema },
  responses: {
    200: { json: quizDetailSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const quizCreateContract = defineContract({
  operationId: "knowledgeQuizCreate",
  tags: ["knowledge"],
  method: "post",
  path: "/subject/:subjectId",
  security: assistantSecurity,
  requiredFeatures: ["quizzes"],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema, body: createQuizBodySchema, contentType: "application/json" },
  responses: {
    201: { json: quizModelSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const quizUpdateContract = defineContract({
  operationId: "knowledgeQuizUpdate",
  tags: ["knowledge"],
  method: "patch",
  path: "/:quizId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizIdParamSchema, body: updateQuizBodySchema, contentType: "application/json" },
  responses: {
    200: { json: quizModelSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const quizDeleteContract = defineContract({
  operationId: "knowledgeQuizDelete",
  tags: ["knowledge"],
  method: "delete",
  path: "/:quizId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizIdParamSchema },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const quizResultsContract = defineContract({
  operationId: "knowledgeQuizResults",
  tags: ["knowledge"],
  method: "get",
  path: "/:quizId/results",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizIdParamSchema },
  responses: {
    200: { json: quizResultsSummarySchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const quizSyncGradesContract = defineContract({
  operationId: "knowledgeQuizSyncGrades",
  tags: ["knowledge"],
  method: "post",
  path: "/:quizId/sync-grades",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizIdParamSchema },
  responses: {
    200: { json: syncGradesResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const quizQuestionStatsContract = defineContract({
  operationId: "knowledgeQuizQuestionStats",
  tags: ["knowledge"],
  method: "get",
  path: "/:quizId/question-stats",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizIdParamSchema },
  responses: {
    200: { json: questionStatsSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Per-team availability windows (proposal #52) ──────────────────────────────
//
// ROUTE ORDERING: all four paths below start with `/:quizId` and then a LITERAL segment
// (`availability` / `my-availability`), so none of them can be shadowed by the bare
// `GET /:quizId` — that contract is a single-segment path and Hono will not match it against a
// two-segment request. The ordering that does matter is within this group and is pinned by a test
// in `knowledgeQuizAvailabilityContracts.test.ts`: `GET /:quizId/my-availability` (student) must
// not be swallowed by `GET /:quizId/availability` (assistant), which is why they are distinct
// literals rather than one path branching on role.

export const quizAvailabilityListContract = defineContract({
  operationId: "knowledgeQuizAvailabilityList",
  tags: ["knowledge"],
  method: "get",
  path: "/:quizId/availability",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizIdParamSchema },
  responses: {
    200: { json: quizTeamWindowListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const quizAvailabilitySetContract = defineContract({
  operationId: "knowledgeQuizAvailabilitySet",
  tags: ["knowledge"],
  method: "put",
  path: "/:quizId/availability/team/:teamId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizTeamWindowParamSchema, body: setQuizTeamWindowBodySchema, contentType: "application/json" },
  responses: {
    200: { json: quizTeamWindowSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const quizAvailabilityClearContract = defineContract({
  operationId: "knowledgeQuizAvailabilityClear",
  tags: ["knowledge"],
  method: "delete",
  path: "/:quizId/availability/team/:teamId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizTeamWindowParamSchema },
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
 * Student-facing read of the caller's OWN effective window. The student id comes from the JWT
 * (`c.get("user").sub`) and there is no parameter for it, so a student cannot read anyone else's
 * window — the endpoint has no shape in which to ask.
 */
export const quizMyAvailabilityContract = defineContract({
  operationId: "knowledgeQuizMyAvailability",
  tags: ["knowledge"],
  method: "get",
  path: "/:quizId/my-availability",
  security: { type: "bearer" as const, roles: ["student" as const] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: quizIdParamSchema },
  responses: {
    200: { json: effectiveQuizWindowSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Mounted at `/knowledge/quizzes`. Deliberately excludes (left on the legacy router):
 * - `GET /subject/:subjectId` — role-branching response shape (see comment above).
 * - `POST /:quizId/start`, `GET /:quizId/my-attempts` — student attempt flows, Android-consumed
 *   (`TapizApi.kt` `knowledge/quizzes/{quizId}/start` / `knowledge/quizzes/{quizId}/my-attempts`).
 */
export const quizContractManifest = defineContractRouter({
  prefix: "/knowledge/quizzes",
  routes: [
    quizDetailContract,
    quizCreateContract,
    quizUpdateContract,
    quizDeleteContract,
    quizResultsContract,
    quizSyncGradesContract,
    quizQuestionStatsContract,
    // #52 — availability windows. Listed after the literal-suffixed routes above for readability;
    // ordering relative to `quizDetailContract` (`GET /:quizId`) is not load-bearing because these
    // are all two-segment paths, but the group's internal order IS pinned by a test.
    quizAvailabilityListContract,
    quizAvailabilitySetContract,
    quizAvailabilityClearContract,
    quizMyAvailabilityContract,
  ],
});
