import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  bulkSetQuestionTagsBodySchema,
  questionIdParamSchema,
  setQuestionTagsBodySchema,
  tagIdParamSchema,
  updateTagBodySchema,
} from "../../schemas/knowledge/bankSchemas";
import { messageResultSchema, questionTagSchema } from "./knowledgeResponses";

const assistantSecurity = { type: "bearer" as const, roles: ["assistant" as const] };

export const tagUpdateContract = defineContract({
  operationId: "knowledgeTagUpdate",
  tags: ["knowledge"],
  method: "patch",
  path: "/tags/:tagId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: tagIdParamSchema, body: updateTagBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: questionTagSchema },
  }, [400, 401, 403, 404, 500]),
});

export const tagDeleteContract = defineContract({
  operationId: "knowledgeTagDelete",
  tags: ["knowledge"],
  method: "delete",
  path: "/tags/:tagId",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: tagIdParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const questionBulkTagsSetContract = defineContract({
  operationId: "knowledgeQuestionBulkTagsSet",
  tags: ["knowledge"],
  method: "put",
  path: "/questions/bulk-tags",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: bulkSetQuestionTagsBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 500]),
});

export const questionTagsSetContract = defineContract({
  operationId: "knowledgeQuestionTagsSet",
  tags: ["knowledge"],
  method: "put",
  path: "/questions/:questionId/tags",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: questionIdParamSchema, body: setQuestionTagsBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

/**
 * Mounted at `/knowledge` (top-level — these legacy routes sit directly on `knowledgeRoutes.ts`'s
 * router, not nested under `/banks`, per the original file's comment: "Tag routes that sit at
 * /knowledge/tags and /knowledge/questions (not under /banks)"). Only ever mounted when the
 * legacy router receives a truthy `tagService` — preserved via the same `if (tagService)` guard
 * in `knowledgeRoutes.ts`.
 */
export const tagContractManifest = defineContractRouter({
  prefix: "/knowledge",
  routes: [tagUpdateContract, tagDeleteContract, questionBulkTagsSetContract, questionTagsSetContract],
});
