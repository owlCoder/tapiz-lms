import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { activityLogQuerySchema } from "../../schemas/activityLog/activityLogSchemas";
import { activityLogPageSchema } from "./activityLogResponses";

export const myActivityLogContract = defineContract({
  operationId: "activityLogMy",
  tags: ["activity-log"],
  method: "get",
  path: "/my",
  security: { type: "bearer", roles: ["assistant"] },
  clientTargets: ["typescript", "android"],
  request: { query: activityLogQuerySchema },
  responses: withErrors({
    200: { json: activityLogPageSchema },
  }, [400, 401, 403, 500]),
});

export const facultyActivityLogContract = defineContract({
  operationId: "activityLogFaculty",
  tags: ["activity-log"],
  method: "get",
  path: "/faculty",
  security: { type: "bearer", roles: ["faculty_manager"] },
  clientTargets: ["typescript"],
  request: { query: activityLogQuerySchema },
  responses: withErrors({
    200: { json: activityLogPageSchema },
  }, [400, 401, 403, 500]),
});

export const activityLogContractManifest = defineContractRouter({
  prefix: "/activity-log",
  routes: [myActivityLogContract, facultyActivityLogContract],
});
