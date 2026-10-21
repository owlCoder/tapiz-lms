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
  createExamPaperPackageSchema,
  examPaperIdParamSchema,
  examPaperSubjectIdParamSchema,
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
  assessmentBlueprintSchema,
  examPaperPackageListSchema,
  examPaperPackageSchema,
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
  clientTargets: ["typescript", "android"],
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
  clientTargets: ["typescript", "android"],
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
  clientTargets: ["typescript", "android"],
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

export const examPaperPackageListContract = defineContract({
  operationId: "examPaperPackageList",
  tags: ["exams"],
  method: "get",
  path: "/subjects/:subjectId/papers",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examPaperSubjectIdParamSchema },
  responses: withErrors({
    200: { json: examPaperPackageListSchema },
  }, [400, 401, 403, 500]),
});

export const examPaperPackageCreateContract = defineContract({
  operationId: "examPaperPackageCreate",
  tags: ["exams"],
  method: "post",
  path: "/subjects/:subjectId/papers",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createExamPaperPackageSchema, contentType: "application/json", params: examPaperSubjectIdParamSchema },
  responses: withErrors({
    201: { json: examPaperPackageSchema },
  }, [400, 401, 403, 404, 500]),
});

export const examPaperPackageGetContract = defineContract({
  operationId: "examPaperPackageGet",
  tags: ["exams"],
  method: "get",
  path: "/papers/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examPaperIdParamSchema },
  responses: withErrors({
    200: { json: examPaperPackageSchema },
  }, [400, 401, 403, 404, 500]),
});

export const examPaperPackageFinalizeContract = defineContract({
  operationId: "examPaperPackageFinalize",
  tags: ["exams"],
  method: "post",
  path: "/papers/:id/finalize",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examPaperIdParamSchema },
  responses: withErrors({
    200: { json: examPaperPackageSchema },
  }, [400, 401, 403, 404, 500]),
});

export const assessmentBlueprintGetContract = defineContract({
  operationId: "assessmentBlueprintGet",
  tags: ["exams"],
  method: "get",
  path: "/papers/:id/blueprint",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: examPaperIdParamSchema },
  responses: withErrors({
    200: { json: assessmentBlueprintSchema },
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
    examPaperPackageListContract,
    examPaperPackageCreateContract,
    examPaperPackageGetContract,
    examPaperPackageFinalizeContract,
    assessmentBlueprintGetContract,
  ],
});
