import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  assignSlotSchema,
  createExamTermSchema,
  examRegisterSchema,
  examRegistrationIdParamSchema,
  examSubjectIdParamSchema,
  examTermIdParamSchema,
  setEligibilityConditionsSchema,
  updateExamTermSchema,
} from "../../schemas/exam/examSchemas";
import {
  eligibilityConditionListSchema,
  examOkResultSchema,
  examRegistrationListSchema,
  examRegistrationSchema,
  examSeatingChartSchema,
  examTermListSchema,
  examTermSchema,
  studentExamTermListSchema,
} from "./examResponses";

export const examTermListContract = defineContract({
  operationId: "examTermList",
  tags: ["exams"],
  method: "get",
  path: "/subjects/:subjectId/terms",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examSubjectIdParamSchema },
  responses: withErrors({
    200: { json: examTermListSchema },
  }, [400, 401, 403, 500]),
});

export const examTermCreateContract = defineContract({
  operationId: "examTermCreate",
  tags: ["exams"],
  method: "post",
  path: "/subjects/:subjectId/terms",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createExamTermSchema, contentType: "application/json", params: examSubjectIdParamSchema },
  responses: withErrors({
    201: { json: examTermSchema },
  }, [400, 401, 403, 500]),
});

export const examTermUpdateContract = defineContract({
  operationId: "examTermUpdate",
  tags: ["exams"],
  method: "patch",
  path: "/terms/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateExamTermSchema, contentType: "application/json", params: examTermIdParamSchema },
  responses: withErrors({
    200: { json: examTermSchema },
  }, [400, 401, 403, 404, 500]),
});

export const examTermDeleteContract = defineContract({
  operationId: "examTermDelete",
  tags: ["exams"],
  method: "delete",
  path: "/terms/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examTermIdParamSchema },
  responses: withErrors({
    200: { json: examOkResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const examRegistrationListContract = defineContract({
  operationId: "examRegistrationList",
  tags: ["exams"],
  method: "get",
  path: "/terms/:id/registrations",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examTermIdParamSchema },
  responses: withErrors({
    200: { json: examRegistrationListSchema },
  }, [400, 401, 403, 404, 500]),
});

export const examMyTermsContract = defineContract({
  operationId: "examMyTerms",
  tags: ["exams"],
  method: "get",
  path: "/my",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({
    200: { json: studentExamTermListSchema },
  }, [401, 403, 500]),
});

/**
 * `body.confirmConflict: true` skips the overlapping-exam-time check the service otherwise runs —
 * the client sets this after showing the student a confirmation dialog for the initial 409.
 */
export const examRegisterContract = defineContract({
  operationId: "examRegister",
  tags: ["exams"],
  method: "post",
  path: "/terms/:id/register",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: examRegisterSchema, contentType: "application/json", params: examTermIdParamSchema },
  responses: withErrors({
    201: { json: examOkResultSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const examUnregisterContract = defineContract({
  operationId: "examUnregister",
  tags: ["exams"],
  method: "delete",
  path: "/terms/:id/register",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examTermIdParamSchema },
  responses: withErrors({
    200: { json: examOkResultSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const examAssignSlotContract = defineContract({
  operationId: "examAssignSlot",
  tags: ["exams"],
  method: "patch",
  path: "/terms/:id/registrations/:registrationId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: assignSlotSchema, contentType: "application/json", params: examRegistrationIdParamSchema },
  responses: withErrors({
    200: { json: examRegistrationSchema },
  }, [400, 401, 403, 404, 500]),
});

export const examEligibilityListContract = defineContract({
  operationId: "examEligibilityList",
  tags: ["exams"],
  method: "get",
  path: "/terms/:id/eligibility",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examTermIdParamSchema },
  responses: withErrors({
    200: { json: eligibilityConditionListSchema },
  }, [400, 401, 403, 404, 500]),
});

/** Replace-all semantics: the payload is the term's full new condition list (same precedent as `randomizeTeams`). */
export const examEligibilitySetContract = defineContract({
  operationId: "examEligibilitySet",
  tags: ["exams"],
  method: "put",
  path: "/terms/:id/eligibility",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: setEligibilityConditionsSchema, contentType: "application/json", params: examTermIdParamSchema },
  responses: withErrors({
    200: { json: eligibilityConditionListSchema },
  }, [400, 401, 403, 404, 500]),
});

export const examSeatingGenerateContract = defineContract({
  operationId: "examSeatingGenerate",
  tags: ["exams"],
  method: "post",
  path: "/terms/:id/seating",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examTermIdParamSchema },
  responses: withErrors({
    200: { json: examSeatingChartSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const examSeatingListContract = defineContract({
  operationId: "examSeatingList",
  tags: ["exams"],
  method: "get",
  path: "/terms/:id/seating",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examTermIdParamSchema },
  responses: withErrors({
    200: { json: examSeatingChartSchema },
  }, [400, 401, 403, 404, 500]),
});

export const examContractManifest = defineContractRouter({
  prefix: "/exams",
  routes: [
    examTermListContract,
    examTermCreateContract,
    examTermUpdateContract,
    examTermDeleteContract,
    examRegistrationListContract,
    examMyTermsContract,
    examRegisterContract,
    examUnregisterContract,
    examAssignSlotContract,
    examEligibilityListContract,
    examEligibilitySetContract,
    examSeatingGenerateContract,
    examSeatingListContract,
  ],
});
