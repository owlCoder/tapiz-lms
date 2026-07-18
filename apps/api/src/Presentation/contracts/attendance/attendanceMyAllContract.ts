import { defineContract } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { myAllAttendanceResponseSchema } from "./attendanceResponses";

export const myAllAttendanceContract = defineContract({
  operationId: "attendanceMyAll",
  tags: ["attendance"],
  method: "get",
  path: "/my-all",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: myAllAttendanceResponseSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});
