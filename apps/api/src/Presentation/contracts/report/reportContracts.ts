import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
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
  responses: {
    200: { json: weeklyReportResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: monthlyReportResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const reportContractManifest = defineContractRouter({
  prefix: "/reports",
  routes: [reportWeeklyContract, reportMonthlyContract],
});
