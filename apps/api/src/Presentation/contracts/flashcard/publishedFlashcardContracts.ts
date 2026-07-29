import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  publishFromBankBodySchema,
  publishedBankIdParamSchema,
  publishedSetIdParamSchema,
  publishedSubjectIdParamSchema,
  setPublishedBodySchema,
} from "../../schemas/flashcardSchemas";
import {
  flashcardOkResultSchema,
  publishedFlashcardListSchema,
  publishedFlashcardSetListSchema,
  publishedFlashcardSetSchema,
  studentPublishedFlashcardSetListSchema,
} from "./flashcardResponses";

/*
 * Assistant-curated flashcards published to a subject's students (proposal #54).
 *
 * Role security is split at the CONTRACT level, not branched inside a shared handler: the
 * mutating routes are `roles: ["assistant"]` and the browse routes are `roles: ["student"]`.
 * A student therefore cannot reach a mutation at all -- the 403 comes from the router before
 * any handler runs -- which is what makes "a student can never mutate a published set" a
 * property of the routing table rather than something a service has to remember.
 *
 * The assistant and student card reads are deliberately two separate operations rather than
 * one dual-role route. They enforce different rules (ownership vs. enrollment + published-ness)
 * and returning the same payload from one handler would mean a role branch in exactly the
 * place a mistake would leak an unpublished answer key.
 */
const assistantSecurity = { type: "bearer" as const, roles: ["assistant" as const] };
const studentSecurity = { type: "bearer" as const, roles: ["student" as const] };

// ── Assistant surface ────────────────────────────────────────────────────────

export const publishedFlashcardSetListContract = defineContract({
  operationId: "publishedFlashcardSetList",
  tags: ["flashcards"],
  method: "get",
  path: "/mine",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: publishedFlashcardSetListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const publishedFlashcardSetCreateContract = defineContract({
  operationId: "publishedFlashcardSetCreate",
  tags: ["flashcards"],
  method: "post",
  path: "/bank/:bankId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: publishFromBankBodySchema, contentType: "application/json", params: publishedBankIdParamSchema },
  responses: {
    201: { json: publishedFlashcardSetSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const publishedFlashcardSetCardsContract = defineContract({
  operationId: "publishedFlashcardSetCards",
  tags: ["flashcards"],
  method: "get",
  path: "/:id/cards",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: publishedSetIdParamSchema },
  responses: {
    200: { json: publishedFlashcardListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const publishedFlashcardSetPublishContract = defineContract({
  operationId: "publishedFlashcardSetPublish",
  tags: ["flashcards"],
  method: "patch",
  path: "/:id/publish",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: setPublishedBodySchema, contentType: "application/json", params: publishedSetIdParamSchema },
  responses: {
    200: { json: publishedFlashcardSetSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const publishedFlashcardSetDeleteContract = defineContract({
  operationId: "publishedFlashcardSetDelete",
  tags: ["flashcards"],
  method: "delete",
  path: "/:id",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: publishedSetIdParamSchema },
  responses: {
    200: { json: flashcardOkResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Student surface: reads only ──────────────────────────────────────────────

export const studentPublishedFlashcardSetListContract = defineContract({
  operationId: "studentPublishedFlashcardSetList",
  tags: ["flashcards"],
  method: "get",
  path: "/subject/:subjectId",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: publishedSubjectIdParamSchema },
  responses: {
    200: { json: studentPublishedFlashcardSetListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * `/study/:id/cards`, not `/:id/cards` — the assistant route already owns that path, and the
 * two cannot be merged because they enforce different rules. The distinct literal prefix keeps
 * the student read a separate, enrollment-gated operation.
 */
export const studentPublishedFlashcardCardsContract = defineContract({
  operationId: "studentPublishedFlashcardCards",
  tags: ["flashcards"],
  method: "get",
  path: "/study/:id/cards",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: publishedSetIdParamSchema },
  responses: {
    200: { json: publishedFlashcardListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/*
 * Manifest ORDER IS SIGNIFICANT: Hono matches in registration order, so every literal-prefixed
 * path must be registered before the `/:id` ones. `/mine`, `/bank/:bankId`, `/subject/:subjectId`
 * and `/study/:id/cards` would all be swallowed by `/:id`-shaped routes if they came after --
 * e.g. a GET `/mine` would match `/:id` and then fail param validation with a 400 instead of
 * listing the caller's sets. `publishedFlashcardContracts.test.ts` pins this.
 */
export const publishedFlashcardContractManifest = defineContractRouter({
  prefix: "/published-flashcards",
  routes: [
    // Literal / distinctly-prefixed paths first.
    publishedFlashcardSetListContract,
    publishedFlashcardSetCreateContract,
    studentPublishedFlashcardSetListContract,
    studentPublishedFlashcardCardsContract,
    // `/:id`-shaped paths last.
    publishedFlashcardSetCardsContract,
    publishedFlashcardSetPublishContract,
    publishedFlashcardSetDeleteContract,
  ],
});
