import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  bankIdParamSchema,
  bankNameBodySchema,
  bankQuestionIdParamSchema,
  bankSubjectParamSchema,
  bulkQuestionsBodySchema,
  createQuestionBodySchema,
  createTagBodySchema,
  drawByDistributionBodySchema,
  drawRandomQuerySchema,
  importBankBodySchema,
  pageQuerySchema,
  questionsPageQuerySchema,
  subjectIdParamSchema,
  updateQuestionBodySchema,
} from "../../schemas/knowledge/bankSchemas";
import {
  bankAttemptExportListSchema,
  bankDeleteSummarySchema,
  importBankResultSchema,
  messageResultSchema,
  questionBankDetailSchema,
  questionBankModelSchema,
  questionBankPagedSchema,
  questionDetailPagedSchema,
  questionDetailSchema,
  questionDetailListSchema,
  questionDrawListSchema,
  questionTagListSchema,
  questionTagSchema,
} from "./knowledgeResponses";

/** All bank routes are assistant-only — mirrors the legacy `bankRoutes.ts` router's per-route `authorize("assistant")`. */
const assistantSecurity = { type: "bearer" as const, roles: ["assistant" as const] };

// ── Banks ──────────────────────────────────────────────────────────────────

export const banksBySubjectContract = defineContract({
  operationId: "knowledgeBanksBySubject",
  tags: ["knowledge"],
  method: "get",
  path: "/subject/:subjectId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema, query: pageQuerySchema },
  responses: withErrors({
    200: { json: questionBankPagedSchema },
  }, [400, 401, 403, 500]),
});

export const bankDeleteSummaryContract = defineContract({
  operationId: "knowledgeBankDeleteSummary",
  tags: ["knowledge"],
  method: "get",
  path: "/:bankId/delete-summary",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema },
  responses: withErrors({
    200: { json: bankDeleteSummarySchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankAttemptsExportContract = defineContract({
  operationId: "knowledgeBankAttemptsExport",
  tags: ["knowledge"],
  method: "get",
  path: "/:bankId/attempts-export",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema },
  responses: withErrors({
    200: { json: bankAttemptExportListSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankDetailContract = defineContract({
  operationId: "knowledgeBankDetail",
  tags: ["knowledge"],
  method: "get",
  path: "/:bankId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema },
  responses: withErrors({
    200: { json: questionBankDetailSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankQuestionsPagedContract = defineContract({
  operationId: "knowledgeBankQuestionsPaged",
  tags: ["knowledge"],
  method: "get",
  path: "/:bankId/questions",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema, query: questionsPageQuerySchema },
  responses: withErrors({
    200: { json: questionDetailPagedSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankDrawRandomContract = defineContract({
  operationId: "knowledgeBankDrawRandom",
  tags: ["knowledge"],
  method: "get",
  path: "/:bankId/random",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema, query: drawRandomQuerySchema },
  responses: withErrors({
    200: { json: questionDrawListSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankImportContract = defineContract({
  operationId: "knowledgeBankImport",
  tags: ["knowledge"],
  method: "post",
  path: "/subject/:subjectId/import",
  security: assistantSecurity,
  requiredFeatures: ["quizzes"],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema, body: importBankBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: importBankResultSchema },
  }, [400, 401, 403, 500]),
});

export const bankCreateContract = defineContract({
  operationId: "knowledgeBankCreate",
  tags: ["knowledge"],
  method: "post",
  path: "/subject/:subjectId",
  security: assistantSecurity,
  requiredFeatures: ["quizzes"],
  clientTargets: ["typescript"],
  request: { params: subjectIdParamSchema, body: bankNameBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: questionBankModelSchema },
  }, [400, 401, 403, 500]),
});

export const bankUpdateContract = defineContract({
  operationId: "knowledgeBankUpdate",
  tags: ["knowledge"],
  method: "patch",
  path: "/:bankId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema, body: bankNameBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: questionBankModelSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankDeleteContract = defineContract({
  operationId: "knowledgeBankDelete",
  tags: ["knowledge"],
  method: "delete",
  path: "/:bankId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankLinkSubjectContract = defineContract({
  operationId: "knowledgeBankLinkSubject",
  tags: ["knowledge"],
  method: "post",
  path: "/:bankId/subjects/:subjectId",
  security: assistantSecurity,
  requiredFeatures: ["quizzes"],
  clientTargets: ["typescript"],
  request: { params: bankSubjectParamSchema },
  responses: withErrors({
    201: { json: messageResultSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const bankUnlinkSubjectContract = defineContract({
  operationId: "knowledgeBankUnlinkSubject",
  tags: ["knowledge"],
  method: "delete",
  path: "/:bankId/subjects/:subjectId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankSubjectParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [401, 403, 404, 500]),
});

// ── Questions ──────────────────────────────────────────────────────────────

export const bankQuestionCreateContract = defineContract({
  operationId: "knowledgeBankQuestionCreate",
  tags: ["knowledge"],
  method: "post",
  path: "/:bankId/questions",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema, body: createQuestionBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: questionDetailSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankQuestionBulkCreateContract = defineContract({
  operationId: "knowledgeBankQuestionBulkCreate",
  tags: ["knowledge"],
  method: "post",
  path: "/:bankId/questions/bulk",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema, body: bulkQuestionsBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: questionDetailListSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankQuestionUpdateContract = defineContract({
  operationId: "knowledgeBankQuestionUpdate",
  tags: ["knowledge"],
  method: "patch",
  path: "/:bankId/questions/:questionId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    params: bankQuestionIdParamSchema,
    body: updateQuestionBodySchema,
    contentType: "application/json",
  },
  responses: withErrors({
    200: { json: questionDetailSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankQuestionDeleteContract = defineContract({
  operationId: "knowledgeBankQuestionDelete",
  tags: ["knowledge"],
  method: "delete",
  path: "/:bankId/questions/:questionId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankQuestionIdParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

// ── Tags (mounted under /banks/:bankId/tags, optional — only when tagService is provided) ──

export const bankTagsListContract = defineContract({
  operationId: "knowledgeBankTagsList",
  tags: ["knowledge"],
  method: "get",
  path: "/:bankId/tags",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema },
  responses: withErrors({
    200: { json: questionTagListSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankTagCreateContract = defineContract({
  operationId: "knowledgeBankTagCreate",
  tags: ["knowledge"],
  method: "post",
  path: "/:bankId/tags",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema, body: createTagBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: questionTagSchema },
  }, [400, 401, 403, 404, 500]),
});

export const bankDrawByDistributionContract = defineContract({
  operationId: "knowledgeBankDrawByDistribution",
  tags: ["knowledge"],
  method: "post",
  path: "/:bankId/draw-by-distribution",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: bankIdParamSchema, body: drawByDistributionBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: questionDrawListSchema },
  }, [400, 401, 403, 404, 500]),
});

/**
 * Mounted at `/banks` (legacy `createBankRouter`'s own prefix when routed from
 * `knowledgeRoutes.ts` — `r.route("/banks", createBankRouter(...))`). The tag routes
 * (`knowledgeBankTagsList`/`knowledgeBankTagCreate`/`knowledgeBankDrawByDistribution`) are
 * only ever mounted when the legacy router receives a truthy `tagService` — see
 * `bankRoutes.ts`'s `if (tagService) { ... }` guard, preserved 1:1 in the contract router.
 */
export const bankContractManifest = defineContractRouter({
  prefix: "/knowledge/banks",
  routes: [
    banksBySubjectContract,
    bankDeleteSummaryContract,
    bankAttemptsExportContract,
    bankDetailContract,
    bankQuestionsPagedContract,
    bankDrawRandomContract,
    bankImportContract,
    bankCreateContract,
    bankUpdateContract,
    bankDeleteContract,
    bankLinkSubjectContract,
    bankUnlinkSubjectContract,
    bankQuestionCreateContract,
    bankQuestionBulkCreateContract,
    bankQuestionUpdateContract,
    bankQuestionDeleteContract,
    bankTagsListContract,
    bankTagCreateContract,
    bankDrawByDistributionContract,
  ],
});
