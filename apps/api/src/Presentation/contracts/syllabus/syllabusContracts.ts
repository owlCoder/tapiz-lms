import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  createSyllabusWeekSchema,
  syllabusSubjectIdParamSchema,
  syllabusWeekIdParamSchema,
  updateSyllabusWeekSchema,
} from "../../schemas/syllabusSchemas";
import { syllabusDeleteResultSchema, syllabusWeekListSchema, syllabusWeekSchema } from "./syllabusResponses";

export const syllabusListContract = defineContract({
  operationId: "syllabusList",
  tags: ["syllabus"],
  method: "get",
  path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant", "student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: syllabusSubjectIdParamSchema },
  responses: {
    200: { json: syllabusWeekListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const syllabusCreateContract = defineContract({
  operationId: "syllabusCreate",
  tags: ["syllabus"],
  method: "post",
  path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createSyllabusWeekSchema, contentType: "application/json", params: syllabusSubjectIdParamSchema },
  responses: {
    201: { json: syllabusWeekSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const syllabusUpdateContract = defineContract({
  operationId: "syllabusUpdate",
  tags: ["syllabus"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateSyllabusWeekSchema, contentType: "application/json", params: syllabusWeekIdParamSchema },
  responses: {
    200: { json: syllabusWeekSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const syllabusDeleteContract = defineContract({
  operationId: "syllabusDelete",
  tags: ["syllabus"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: syllabusWeekIdParamSchema },
  responses: {
    200: { json: syllabusDeleteResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const syllabusContractManifest = defineContractRouter({
  prefix: "/syllabus",
  routes: [syllabusListContract, syllabusCreateContract, syllabusUpdateContract, syllabusDeleteContract],
});
