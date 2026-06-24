import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { saveDraftBodySchema, entityIdQuerySchema } from "../../schemas/draftSchemas";
import { draftDeleteResultSchema, draftListResultSchema, draftOrNullSchema, draftSchema } from "./draftResponses";

/**
 * Loose string param schema on purpose: `entityType` validity (`post`/`material`/`form`) is
 * checked inside the handler via the existing `isValidEntityType` + `structuredError(UNKNOWN_ENTITY_TYPE)`
 * path, not here — a Zod `z.enum(...)` path-param schema would reject invalid values with a
 * generic `{message}` (via `parseParams`'s `HTTPException`), silently dropping the `code` field
 * the legacy router's response carries. Preserving that exact structured-error shape is required.
 */
const entityTypeParamSchema = z.object({ entityType: z.string() });

export const listDraftsContract = defineContract({
  operationId: "draftList",
  tags: ["drafts"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: draftListResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const saveDraftContract = defineContract({
  operationId: "draftSave",
  tags: ["drafts"],
  method: "put",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: saveDraftBodySchema, contentType: "application/json" },
  responses: {
    200: { json: draftSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const getDraftContract = defineContract({
  operationId: "draftGet",
  tags: ["drafts"],
  method: "get",
  path: "/:entityType",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: entityTypeParamSchema, query: entityIdQuerySchema },
  responses: {
    200: { json: draftOrNullSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deleteDraftContract = defineContract({
  operationId: "draftDelete",
  tags: ["drafts"],
  method: "delete",
  path: "/:entityType",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: entityTypeParamSchema, query: entityIdQuerySchema },
  responses: {
    200: { json: draftDeleteResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const draftContractManifest = defineContractRouter({
  prefix: "/drafts",
  routes: [listDraftsContract, saveDraftContract, getDraftContract, deleteDraftContract],
});
