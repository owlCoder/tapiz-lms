import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { personalizationSchema, updatePersonalizationBodySchema } from "../../schemas/personalization/personalizationSchemas";

const ALL_ROLES = ["student", "assistant", "faculty_manager", "super_admin"] as const;

/** The signed-in user's pinned menu pages and home page layout. */
export const getPersonalizationContract = defineContract({
  operationId: "personalizationGet",
  tags: ["personalization"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: [...ALL_ROLES] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({
    200: { json: personalizationSchema },
  }, [401, 403, 500]),
});

export const updatePersonalizationContract = defineContract({
  operationId: "personalizationUpdate",
  tags: ["personalization"],
  method: "patch",
  path: "/",
  security: { type: "bearer", roles: [...ALL_ROLES] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updatePersonalizationBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: personalizationSchema },
  }, [400, 401, 403, 500]),
});

export const personalizationContractManifest = defineContractRouter({
  prefix: "/personalization",
  routes: [getPersonalizationContract, updatePersonalizationContract],
});
