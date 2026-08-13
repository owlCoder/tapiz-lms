import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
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
  responses: withErrors({
    200: { json: assistantListSchema },
  }, [401, 403, 500]),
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
  responses: withErrors({
    200: { json: updateInstitutionResultSchema },
  }, [400, 401, 403, 500]),
});

export const assistantContractManifest = defineContractRouter({
  prefix: "/assistants",
  routes: [assistantGetAllContract, assistantUpdateMyInstitutionContract],
});
