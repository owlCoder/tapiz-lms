import { defineContract } from "../defineContract";
import { withErrors } from "../envelopes";
import { myAllAttendanceResponseSchema } from "./attendanceResponses";

export const myAllAttendanceContract = defineContract({
  operationId: "attendanceMyAll",
  tags: ["attendance"],
  method: "get",
  path: "/my-all",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: myAllAttendanceResponseSchema },
  }, [401, 403, 500]),
});
