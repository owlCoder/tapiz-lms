import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { activityLogQuerySchema } from "../../schemas/activityLogSchemas";
import { activityLogPageSchema } from "./activityLogResponses";

export const myActivityLogContract = defineContract({
  operationId: "activityLogMy",
  tags: ["activity-log"],
  method: "get",
  path: "/my",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: activityLogQuerySchema },
  responses: {
    200: { json: activityLogPageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const facultyActivityLogContract = defineContract({
  operationId: "activityLogFaculty",
  tags: ["activity-log"],
  method: "get",
  path: "/faculty",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { query: activityLogQuerySchema },
  responses: {
    200: { json: activityLogPageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const activityLogContractManifest = defineContractRouter({
  prefix: "/activity-log",
  routes: [myActivityLogContract, facultyActivityLogContract],
});
