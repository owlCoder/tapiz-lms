import { defineContract } from "../defineContract";
import { withErrors } from "../envelopes";
import { attendanceHeatmapQuerySchema } from "../../schemas/attendance/attendanceSchemas";
import { attendanceHeatmapSchema } from "./attendanceResponses";

export const attendanceHeatmapContract = defineContract({
  operationId: "attendanceHeatmap",
  tags: ["attendance"],
  method: "get",
  path: "/heatmap",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["analytics"],
  // Android-excluded: same precedent as attendanceWeeklyTrend/attendanceMatrix — this is an
  // assistant desktop analytics view with no Android consumer today. Keep TS-only until one lands.
  clientTargets: ["typescript"],
  request: { query: attendanceHeatmapQuerySchema },
  responses: withErrors({
    200: { json: attendanceHeatmapSchema },
  }, [400, 401, 403, 500]),
});
