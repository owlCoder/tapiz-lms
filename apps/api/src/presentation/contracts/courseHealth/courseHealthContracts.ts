import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { courseHealthResponseSchema } from "./courseHealthResponses";

export const courseHealthSubjectContract = defineContract({
  operationId: "courseHealthSubject",
  tags: ["course-health"],
  method: "get",
  path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["analytics"],
  clientTargets: ["typescript"],
  request: { params: z.object({ subjectId: z.coerce.number().int().positive() }) },
  responses: withErrors({ 200: { json: courseHealthResponseSchema } }, [400, 401, 403, 500]),
});

export const courseHealthContractManifest = defineContractRouter({
  prefix: "/course-health",
  routes: [courseHealthSubjectContract],
});
