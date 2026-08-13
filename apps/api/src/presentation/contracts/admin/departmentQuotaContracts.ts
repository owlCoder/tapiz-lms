import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { departmentQuotaParamSchema, upsertDepartmentQuotaSchema } from "../../schemas/admin/departmentQuotaSchemas";
import { departmentQuotaSchema } from "./departmentQuotaResponses";

/** Faculty manager (own faculty, enforced in the handler/service) or super_admin (any faculty). */
const departmentQuotaSecurity = { type: "bearer" as const, roles: ["faculty_manager" as const, "super_admin" as const] };

export const departmentQuotaGetContract = defineContract({
  operationId: "departmentQuotaGet",
  tags: ["admin", "departments"],
  method: "get",
  path: "/departments/:departmentId/quota",
  security: departmentQuotaSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: departmentQuotaParamSchema },
  responses: withErrors({
    200: { json: departmentQuotaSchema },
  }, [400, 401, 403, 404, 500]),
});

export const departmentQuotaUpsertContract = defineContract({
  operationId: "departmentQuotaUpsert",
  tags: ["admin", "departments"],
  method: "put",
  path: "/departments/:departmentId/quota",
  security: departmentQuotaSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: departmentQuotaParamSchema, body: upsertDepartmentQuotaSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: departmentQuotaSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const departmentQuotaContractManifest = defineContractRouter({
  prefix: "/admin",
  routes: [departmentQuotaGetContract, departmentQuotaUpsertContract],
});
