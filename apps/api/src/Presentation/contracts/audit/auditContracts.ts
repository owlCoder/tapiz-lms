import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { auditQuerySchema } from "../../schemas/auditSchemas";
import { auditPageSchema } from "./auditResponses";

export const auditGetAllContract = defineContract({
  operationId: "auditGetAll",
  tags: ["audit"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: auditQuerySchema },
  responses: {
    200: { json: auditPageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const auditGetForFacultyContract = defineContract({
  operationId: "auditGetForFaculty",
  tags: ["audit"],
  method: "get",
  path: "/my-faculty",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { query: auditQuerySchema },
  responses: {
    200: { json: auditPageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const auditContractManifest = defineContractRouter({
  prefix: "/audit",
  routes: [auditGetAllContract, auditGetForFacultyContract],
});
