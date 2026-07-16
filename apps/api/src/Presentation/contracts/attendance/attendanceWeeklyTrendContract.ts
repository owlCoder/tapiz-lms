import { defineContract } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { subjectIdQuerySchema } from "../../schemas/attendanceSchemas";
import { attendanceWeeklyTrendSchema } from "./attendanceResponses";

export const attendanceWeeklyTrendContract = defineContract({
  operationId: "attendanceWeeklyTrend",
  tags: ["attendance"],
  method: "get",
  path: "/weekly-trend",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["analytics"],
  // Android-excluded: no Android consumer today, same precedent as attendanceMatrixContract/
  // studentStatsContract. Keep TS-only until a real consumer lands.
  clientTargets: ["typescript"],
  request: { query: subjectIdQuerySchema },
  responses: {
    200: { json: attendanceWeeklyTrendSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});
