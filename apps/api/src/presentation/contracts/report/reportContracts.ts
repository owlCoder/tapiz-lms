import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { monthlyReportResultSchema, weeklyReportResultSchema } from "./reportResponses";

export const reportWeeklyContract = defineContract({
  operationId: "reportWeekly",
  tags: ["reports"],
  method: "get",
  path: "/weekly",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: weeklyReportResultSchema },
  }, [401, 403, 500]),
});

export const reportMonthlyContract = defineContract({
  operationId: "reportMonthly",
  tags: ["reports"],
  method: "get",
  path: "/monthly",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: monthlyReportResultSchema },
  }, [401, 403, 500]),
});

export const reportContractManifest = defineContractRouter({
  prefix: "/reports",
  routes: [reportWeeklyContract, reportMonthlyContract],
});
