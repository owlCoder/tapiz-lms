import { defineContract } from "../defineContract";
import { withErrors } from "../envelopes";
import { subjectIdQuerySchema } from "../../schemas/attendance/attendanceSchemas";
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
  responses: withErrors({
    200: { json: attendanceWeeklyTrendSchema },
  }, [400, 401, 403, 500]),
});
