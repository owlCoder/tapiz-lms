import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  createFlashcardBodySchema,
  createFlashcardSetBodySchema,
  createFlashcardShareLinkBodySchema,
  flashcardIdParamSchema,
  flashcardSetIdParamSchema,
  updateFlashcardBodySchema,
  updateFlashcardSetBodySchema,
} from "../../schemas/flashcard/flashcardSchemas";
import {
  flashcardListSchema,
  flashcardOkResultSchema,
  flashcardSchema,
  flashcardSetListSchema,
  flashcardSetSchema,
  flashcardShareLinkSchema,
} from "./flashcardResponses";

const studentSecurity = { type: "bearer" as const, roles: ["student" as const] };

export const flashcardSetListContract = defineContract({
  operationId: "flashcardSetList",
  tags: ["flashcards"],
  method: "get",
  path: "/sets",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: flashcardSetListSchema },
  }, [401, 403, 500]),
});

export const flashcardSetCreateContract = defineContract({
  operationId: "flashcardSetCreate",
  tags: ["flashcards"],
  method: "post",
  path: "/sets",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createFlashcardSetBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: flashcardSetSchema },
  }, [400, 401, 403, 500]),
});

export const flashcardSetUpdateContract = defineContract({
  operationId: "flashcardSetUpdate",
  tags: ["flashcards"],
  method: "patch",
  path: "/sets/:id",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateFlashcardSetBodySchema, contentType: "application/json", params: flashcardSetIdParamSchema },
  responses: withErrors({
    200: { json: flashcardSetSchema },
  }, [400, 401, 403, 500]),
});

export const flashcardSetDeleteContract = defineContract({
  operationId: "flashcardSetDelete",
  tags: ["flashcards"],
  method: "delete",
  path: "/sets/:id",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: flashcardSetIdParamSchema },
  responses: withErrors({
    200: { json: flashcardOkResultSchema },
  }, [401, 403, 500]),
});

export const flashcardListContract = defineContract({
  operationId: "flashcardList",
  tags: ["flashcards"],
  method: "get",
  path: "/sets/:id/cards",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: flashcardSetIdParamSchema },
  responses: withErrors({
    200: { json: flashcardListSchema },
  }, [401, 403, 500]),
});

export const flashcardCreateContract = defineContract({
  operationId: "flashcardCreate",
  tags: ["flashcards"],
  method: "post",
  path: "/sets/:id/cards",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createFlashcardBodySchema, contentType: "application/json", params: flashcardSetIdParamSchema },
  responses: withErrors({
    201: { json: flashcardSchema },
  }, [400, 401, 403, 500]),
});

export const flashcardUpdateContract = defineContract({
  operationId: "flashcardUpdate",
  tags: ["flashcards"],
  method: "patch",
  path: "/sets/:id/cards/:cardId",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateFlashcardBodySchema, contentType: "application/json", params: flashcardIdParamSchema },
  responses: withErrors({
    200: { json: flashcardSchema },
  }, [400, 401, 403, 404, 500]),
});

export const flashcardDeleteContract = defineContract({
  operationId: "flashcardDelete",
  tags: ["flashcards"],
  method: "delete",
  path: "/sets/:id/cards/:cardId",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: flashcardIdParamSchema },
  responses: withErrors({
    200: { json: flashcardOkResultSchema },
  }, [401, 403, 404, 500]),
});

export const flashcardShareLinkGetContract = defineContract({
  operationId: "flashcardShareLinkGet",
  tags: ["flashcards"],
  method: "get",
  path: "/sets/:id/share",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: flashcardSetIdParamSchema },
  responses: withErrors({
    200: { json: flashcardShareLinkSchema.nullable() },
  }, [401, 403, 500]),
});

export const flashcardShareLinkCreateContract = defineContract({
  operationId: "flashcardShareLinkCreate",
  tags: ["flashcards"],
  method: "post",
  path: "/sets/:id/share",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createFlashcardShareLinkBodySchema, contentType: "application/json", params: flashcardSetIdParamSchema },
  responses: withErrors({
    201: { json: flashcardShareLinkSchema },
  }, [400, 401, 403, 500]),
});

export const flashcardShareLinkRevokeContract = defineContract({
  operationId: "flashcardShareLinkRevoke",
  tags: ["flashcards"],
  method: "delete",
  path: "/sets/:id/share",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: flashcardSetIdParamSchema },
  responses: withErrors({
    200: { json: flashcardOkResultSchema },
  }, [401, 403, 500]),
});

export const flashcardContractManifest = defineContractRouter({
  prefix: "/flashcards",
  routes: [
    flashcardSetListContract,
    flashcardSetCreateContract,
    flashcardSetUpdateContract,
    flashcardSetDeleteContract,
    flashcardListContract,
    flashcardCreateContract,
    flashcardUpdateContract,
    flashcardDeleteContract,
    flashcardShareLinkGetContract,
    flashcardShareLinkCreateContract,
    flashcardShareLinkRevokeContract,
  ],
});
