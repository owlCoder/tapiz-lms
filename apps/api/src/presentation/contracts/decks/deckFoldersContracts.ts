import { defineContract, defineContractRouter, type ContractClientTarget } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  createDeckFolderSchema,
  deckFolderIdParamSchema,
  deckFolderShareParamSchema,
  moveDeckFolderSchema,
  shareDeckFolderSchema,
  updateDeckFolderSchema,
} from "../../schemas/decks/deckSchemas";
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
  responses: withErrors({
    201: { json: deckFolderSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: deckFolderSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: deckFolderSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: okResultSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    201: { json: okResultSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: okResultSchema },
  }, [400, 401, 403, 404, 500]),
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
