import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { auditQuerySchema } from "../../schemas/audit/auditSchemas";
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
  responses: withErrors({
    200: { json: auditPageSchema },
  }, [400, 401, 403, 500]),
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
  responses: withErrors({
    200: { json: auditPageSchema },
  }, [400, 401, 403, 500]),
});

export const auditContractManifest = defineContractRouter({
  prefix: "/audit",
  routes: [auditGetAllContract, auditGetForFacultyContract],
});
