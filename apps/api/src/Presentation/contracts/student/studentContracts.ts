import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { studentIdParamSchema, studentListQuerySchema, updateStudentBodySchema } from "../../schemas/studentSchemas";
import { studentFilterOptionsSchema, studentFullSchema, studentPageSchema, studentPublicListSchema, studentPublicSchema, okResultSchema } from "./studentResponses";

export const studentFilterOptionsContract = defineContract({
  operationId: "studentFilterOptions",
  tags: ["students"],
  method: "get",
  path: "/filter-options",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: studentFilterOptionsSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const studentListContract = defineContract({
  operationId: "studentList",
  tags: ["students"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: studentListQuerySchema },
  responses: {
    200: { json: studentPageSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const studentPendingContract = defineContract({
  operationId: "studentPending",
  tags: ["students"],
  method: "get",
  path: "/pending",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: studentPublicListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const studentMeContract = defineContract({
  operationId: "studentMe",
  tags: ["students"],
  method: "get",
  path: "/me",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: studentPublicSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const studentUpdateContract = defineContract({
  operationId: "studentUpdate",
  tags: ["students"],
  method: "put",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateStudentBodySchema, contentType: "application/json", params: studentIdParamSchema },
  responses: {
    200: { json: studentFullSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const studentDeleteContract = defineContract({
  operationId: "studentDelete",
  tags: ["students"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant", "faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: studentIdParamSchema },
  responses: {
    200: { json: okResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const studentContractManifest = defineContractRouter({
  prefix: "/students",
  routes: [
    studentFilterOptionsContract,
    studentListContract,
    studentPendingContract,
    studentMeContract,
    studentUpdateContract,
    studentDeleteContract,
  ],
});
