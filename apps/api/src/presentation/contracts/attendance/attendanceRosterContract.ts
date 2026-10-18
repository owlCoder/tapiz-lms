import { z } from "zod";
import { defineContract } from "../defineContract";
import { withErrors } from "../envelopes";
import { sessionIdParamSchema } from "../../schemas/attendance/attendanceSchemas";

export const attendanceSessionRosterContract = defineContract({
  operationId: "attendanceSessionRoster", tags: ["attendance"], method: "get",
  path: "/session-roster/:sessionId",
  security: { type: "bearer", roles: ["assistant"] }, requiredFeatures: [],
  clientTargets: ["typescript", "android"], request: { params: sessionIdParamSchema },
  responses: withErrors({ 200: { json: z.array(z.object({
    student: z.object({ id: z.int(), firstName: z.string(), lastName: z.string(),
      indexNumber: z.int(), enrollmentYear: z.int(), smer: z.string() }),
    recordedAt: z.string(),
  })) } }, [400, 401, 403, 404, 500]),
});
