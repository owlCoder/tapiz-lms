import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { fmActivateLicenseSchema } from "../../schemas/license/licenseSchemas";
import { licenseActivateResultSchema, licenseCurrentResultSchema } from "./licenseResponses";

export const licenseCurrentContract = defineContract({
  operationId: "licenseCurrent",
  tags: ["license"],
  method: "get",
  path: "/current",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: licenseCurrentResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const licenseActivateContract = defineContract({
  operationId: "licenseActivate",
  tags: ["license"],
  method: "post",
  path: "/activate",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: fmActivateLicenseSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: licenseActivateResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const licenseContractManifest = defineContractRouter({
  prefix: "/licenses",
  routes: [licenseCurrentContract, licenseActivateContract],
});
