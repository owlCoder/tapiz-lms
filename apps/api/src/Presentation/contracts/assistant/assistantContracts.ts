import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { updateInstitutionSchema } from "../../schemas/admin/adminSchemas";
import { assistantListSchema, updateInstitutionResultSchema } from "./assistantResponses";

export const assistantGetAllContract = defineContract({
  operationId: "assistantGetAll",
  tags: ["assistants"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: assistantListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const assistantUpdateMyInstitutionContract = defineContract({
  operationId: "assistantUpdateMyInstitution",
  tags: ["assistants"],
  method: "patch",
  path: "/me/institution",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateInstitutionSchema, contentType: "application/json" },
  responses: {
    200: { json: updateInstitutionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const assistantContractManifest = defineContractRouter({
  prefix: "/assistants",
  routes: [assistantGetAllContract, assistantUpdateMyInstitutionContract],
});
