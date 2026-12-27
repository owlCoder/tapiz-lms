import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { studentIdParamSchema, studentListQuerySchema, updateStudentBodySchema } from "../../schemas/student/studentSchemas";
import { studentFilterOptionsSchema, studentFullSchema, studentPageSchema, studentPublicListSchema, studentPublicSchema, okResultSchema } from "./studentResponses";

export const studentFilterOptionsContract = defineContract({
  operationId: "studentFilterOptions",
  tags: ["students"],
  method: "get",
  path: "/filter-options",
  security: { type: "bearer", roles: ["assistant"] },
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({
    200: { json: studentFilterOptionsSchema },
  }, [400, 401, 403, 500]),
});

export const studentListContract = defineContract({
  operationId: "studentList",
  tags: ["students"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  clientTargets: ["typescript", "android"],
  request: { query: studentListQuerySchema },
  responses: withErrors({
    200: { json: studentPageSchema },
  }, [401, 403, 500]),
});

export const studentPendingContract = defineContract({
  operationId: "studentPending",
  tags: ["students"],
  method: "get",
  path: "/pending",
  security: { type: "bearer", roles: ["assistant"] },
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({
    200: { json: studentPublicListSchema },
  }, [400, 401, 403, 500]),
});

export const studentMeContract = defineContract({
  operationId: "studentMe",
  tags: ["students"],
  method: "get",
  path: "/me",
  security: { type: "bearer", roles: ["student"] },
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({
    200: { json: studentPublicSchema },
  }, [401, 403, 404, 500]),
});

export const studentTranscriptPdfContract = defineContract({
  operationId: "studentTranscriptPdf",
  tags: ["students"],
  method: "get",
  path: "/me/transcript.pdf",
  security: { type: "bearer", roles: ["student"] },
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({
    200: { binary: true, contentType: "application/pdf" },
  }, [401, 403, 404, 500, 503]),
});

export const studentUpdateContract = defineContract({
  operationId: "studentUpdate",
  tags: ["students"],
  method: "put",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  clientTargets: ["typescript"],
  request: { body: updateStudentBodySchema, contentType: "application/json", params: studentIdParamSchema },
  responses: withErrors({
    200: { json: studentFullSchema },
  }, [400, 401, 403, 404, 500]),
});

export const studentDeleteContract = defineContract({
  operationId: "studentDelete",
  tags: ["students"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant", "faculty_manager", "super_admin"], facultyScoped: true },
  clientTargets: ["typescript"],
  request: { params: studentIdParamSchema },
  responses: withErrors({
    200: { json: okResultSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const studentContractManifest = defineContractRouter({
  prefix: "/students",
  routes: [
    studentFilterOptionsContract,
    studentListContract,
    studentPendingContract,
    studentMeContract, studentTranscriptPdfContract,
    studentUpdateContract,
    studentDeleteContract,
  ],
});
