import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  createScoresheetVersionBodySchema, scoresheetVersionIdParamSchema, scoresheetVersionQuerySchema,
} from "../../schemas/scoresheet/scoresheetVersionSchemas";
import { sheetVersionListSchema, sheetVersionSchema } from "./scoreSheetResponses";

// Mounted at app.ts:45 -> app.route("/versions", routers.versionHistory).
// All three routes are assistant-only in the legacy handler (authenticate + authorize("assistant")).

export const scoresheetVersionCreateContract = defineContract({
  operationId: "scoresheetVersionCreate",
  tags: ["scoresheet"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createScoresheetVersionBodySchema, contentType: "application/json" },
  responses: {
    201: { json: sheetVersionSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoresheetVersionListContract = defineContract({
  operationId: "scoresheetVersionList",
  tags: ["scoresheet"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { query: scoresheetVersionQuerySchema },
  responses: {
    200: { json: sheetVersionListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// Explicit `VERSION_NOT_FOUND` 404 mirrors the legacy handler's manual
// `if (result.value === null) return sendError(..., 404)` check (the service itself returns Ok(null)
// rather than an Err for "not found", so this isn't reflected in `result.ok`/`statusCode`).
export const scoresheetVersionGetContract = defineContract({
  operationId: "scoresheetVersionGet",
  tags: ["scoresheet"],
  method: "get",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: scoresheetVersionIdParamSchema },
  responses: {
    200: { json: sheetVersionSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const scoresheetVersionContractManifest = defineContractRouter({
  prefix: "/versions",
  routes: [
    scoresheetVersionCreateContract,
    scoresheetVersionListContract,
    scoresheetVersionGetContract,
  ],
});
