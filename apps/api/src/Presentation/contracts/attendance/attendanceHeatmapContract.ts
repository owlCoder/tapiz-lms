import { defineContract } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { attendanceHeatmapQuerySchema } from "../../schemas/attendanceSchemas";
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
  responses: {
    200: { json: attendanceHeatmapSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});
