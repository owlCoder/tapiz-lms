import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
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
  responses: {
    200: { json: departmentQuotaSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: departmentQuotaSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const departmentQuotaContractManifest = defineContractRouter({
  prefix: "/admin",
  routes: [departmentQuotaGetContract, departmentQuotaUpsertContract],
});
