import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  createSyllabusWeekSchema,
  syllabusSubjectIdParamSchema,
  syllabusWeekIdParamSchema,
  updateSyllabusWeekSchema,
} from "../../schemas/syllabus/syllabusSchemas";
import { syllabusDeleteResultSchema, syllabusWeekListSchema, syllabusWeekSchema } from "./syllabusResponses";

export const syllabusListContract = defineContract({
  operationId: "syllabusList",
  tags: ["syllabus"],
  method: "get",
  path: "/subjects/:subjectId",
  security: { type: "bearer", roles: ["assistant", "student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: syllabusSubjectIdParamSchema },
  responses: withErrors({
    200: { json: syllabusWeekListSchema },
  }, [400, 401, 403, 500]),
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
  responses: withErrors({
    201: { json: syllabusWeekSchema },
  }, [400, 401, 403, 409, 500]),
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
  responses: withErrors({
    200: { json: syllabusWeekSchema },
  }, [400, 401, 403, 404, 409, 500]),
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
  responses: withErrors({
    200: { json: syllabusDeleteResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const syllabusContractManifest = defineContractRouter({
  prefix: "/syllabus",
  routes: [syllabusListContract, syllabusCreateContract, syllabusUpdateContract, syllabusDeleteContract],
});
