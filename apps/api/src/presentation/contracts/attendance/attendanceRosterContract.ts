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

/** Web-only: how many accepted scans still wait for the database, and whether saving works. */
export const attendanceSessionBufferContract = defineContract({
  operationId: "attendanceSessionBuffer", tags: ["attendance"], method: "get",
  path: "/session-buffer/:sessionId",
  security: { type: "bearer", roles: ["assistant"] }, requiredFeatures: [],
  clientTargets: ["typescript"], request: { params: sessionIdParamSchema },
  responses: withErrors({ 200: { json: z.object({
    cacheAvailable: z.boolean(),
    pending: z.int().nullable(),
    pendingStudentIds: z.array(z.int()),
    oldestPendingAt: z.string().nullable(),
    lastFlushAt: z.string().nullable(),
    lastFlushError: z.object({ at: z.string(), failedSessions: z.int() }).nullable(),
  }) } }, [400, 401, 403, 404, 500]),
});
