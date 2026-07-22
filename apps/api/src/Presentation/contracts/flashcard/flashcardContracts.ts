import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  createFlashcardBodySchema,
  createFlashcardSetBodySchema,
  createFlashcardShareLinkBodySchema,
  flashcardIdParamSchema,
  flashcardSetIdParamSchema,
  updateFlashcardBodySchema,
  updateFlashcardSetBodySchema,
} from "../../schemas/flashcardSchemas";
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
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: flashcardSetListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardSetCreateContract = defineContract({
  operationId: "flashcardSetCreate",
  tags: ["flashcards"],
  method: "post",
  path: "/sets",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createFlashcardSetBodySchema, contentType: "application/json" },
  responses: {
    201: { json: flashcardSetSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardSetUpdateContract = defineContract({
  operationId: "flashcardSetUpdate",
  tags: ["flashcards"],
  method: "patch",
  path: "/sets/:id",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateFlashcardSetBodySchema, contentType: "application/json", params: flashcardSetIdParamSchema },
  responses: {
    200: { json: flashcardSetSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardSetDeleteContract = defineContract({
  operationId: "flashcardSetDelete",
  tags: ["flashcards"],
  method: "delete",
  path: "/sets/:id",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: flashcardSetIdParamSchema },
  responses: {
    200: { json: flashcardOkResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardListContract = defineContract({
  operationId: "flashcardList",
  tags: ["flashcards"],
  method: "get",
  path: "/sets/:id/cards",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: flashcardSetIdParamSchema },
  responses: {
    200: { json: flashcardListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardCreateContract = defineContract({
  operationId: "flashcardCreate",
  tags: ["flashcards"],
  method: "post",
  path: "/sets/:id/cards",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createFlashcardBodySchema, contentType: "application/json", params: flashcardSetIdParamSchema },
  responses: {
    201: { json: flashcardSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardUpdateContract = defineContract({
  operationId: "flashcardUpdate",
  tags: ["flashcards"],
  method: "patch",
  path: "/sets/:id/cards/:cardId",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateFlashcardBodySchema, contentType: "application/json", params: flashcardIdParamSchema },
  responses: {
    200: { json: flashcardSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardDeleteContract = defineContract({
  operationId: "flashcardDelete",
  tags: ["flashcards"],
  method: "delete",
  path: "/sets/:id/cards/:cardId",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: flashcardIdParamSchema },
  responses: {
    200: { json: flashcardOkResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardShareLinkGetContract = defineContract({
  operationId: "flashcardShareLinkGet",
  tags: ["flashcards"],
  method: "get",
  path: "/sets/:id/share",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: flashcardSetIdParamSchema },
  responses: {
    200: { json: flashcardShareLinkSchema.nullable() },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardShareLinkCreateContract = defineContract({
  operationId: "flashcardShareLinkCreate",
  tags: ["flashcards"],
  method: "post",
  path: "/sets/:id/share",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createFlashcardShareLinkBodySchema, contentType: "application/json", params: flashcardSetIdParamSchema },
  responses: {
    201: { json: flashcardShareLinkSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const flashcardShareLinkRevokeContract = defineContract({
  operationId: "flashcardShareLinkRevoke",
  tags: ["flashcards"],
  method: "delete",
  path: "/sets/:id/share",
  security: studentSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: flashcardSetIdParamSchema },
  responses: {
    200: { json: flashcardOkResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
