import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { fmActivateLicenseSchema } from "../../schemas/licenseSchemas";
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
  responses: {
    200: { json: licenseCurrentResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: licenseActivateResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseContractManifest = defineContractRouter({
  prefix: "/licenses",
  routes: [licenseCurrentContract, licenseActivateContract],
});
