import { defineContract, defineContractRouter, type ContractClientTarget } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  createDeckFolderSchema,
  deckFolderIdParamSchema,
  deckFolderShareParamSchema,
  moveDeckFolderSchema,
  shareDeckFolderSchema,
  updateDeckFolderSchema,
} from "../../schemas/deckSchemas";
import { deckFolderSchema, okResultSchema } from "./decksResponses";

/** Same Kotlin-codegen reasoning as decksContracts.ts — decks have no Android consumer. */
const clients = (): ContractClientTarget[] => ["typescript"];

export const deckFolderCreateContract = defineContract({
  operationId: "deckFolderCreate",
  tags: ["decks"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { body: createDeckFolderSchema, contentType: "application/json" },
  responses: {
    201: { json: deckFolderSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deckFolderUpdateContract = defineContract({
  operationId: "deckFolderUpdate",
  tags: ["decks"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckFolderIdParamSchema, body: updateDeckFolderSchema, contentType: "application/json" },
  responses: {
    200: { json: deckFolderSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deckFolderMoveContract = defineContract({
  operationId: "deckFolderMove",
  tags: ["decks"],
  method: "post",
  path: "/:id/move",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckFolderIdParamSchema, body: moveDeckFolderSchema, contentType: "application/json" },
  responses: {
    200: { json: deckFolderSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deckFolderDeleteContract = defineContract({
  operationId: "deckFolderDelete",
  tags: ["decks"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckFolderIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deckFolderShareContract = defineContract({
  operationId: "deckFolderShare",
  tags: ["decks"],
  method: "post",
  path: "/:id/shares",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckFolderIdParamSchema, body: shareDeckFolderSchema, contentType: "application/json" },
  responses: {
    201: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deckFolderUnshareContract = defineContract({
  operationId: "deckFolderUnshare",
  tags: ["decks"],
  method: "delete",
  path: "/:id/shares/:assistantId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["decks"],
  clientTargets: clients(),
  request: { params: deckFolderShareParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deckFoldersContractManifest = defineContractRouter({
  prefix: "/deck-folders",
  routes: [
    deckFolderCreateContract,
    deckFolderUpdateContract,
    deckFolderMoveContract,
    deckFolderDeleteContract,
    deckFolderShareContract,
    deckFolderUnshareContract,
  ],
});
