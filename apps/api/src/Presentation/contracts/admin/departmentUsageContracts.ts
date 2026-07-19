import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { departmentUsageListSchema } from "./departmentUsageResponses";

/** Faculty manager (own faculty, enforced in the handler) or super_admin (any faculty). */
const departmentUsageSecurity = { type: "bearer" as const, roles: ["faculty_manager" as const, "super_admin" as const] };

export const departmentUsageParamSchema = z.object({
  facultyId: z.coerce.number().int().positive(),
});

export const departmentUsageListContract = defineContract({
  operationId: "departmentUsageList",
  tags: ["admin", "departments"],
  method: "get",
  path: "/faculties/:facultyId/department-usage",
  security: departmentUsageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: departmentUsageParamSchema },
  responses: {
    200: { json: departmentUsageListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const departmentUsageContractManifest = defineContractRouter({
  prefix: "/admin",
  routes: [departmentUsageListContract],
});
