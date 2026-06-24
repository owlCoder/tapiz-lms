import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { departmentIdParamSchema, facultyIdParamSchema, universityIdParamSchema } from "../../schemas/institutionSchemas";
import { chairSchema, departmentSchema, facultySchema, studyProgramSchema, universitySchema } from "./institutionResponses";

export const listUniversitiesContract = defineContract({
  operationId: "institutionListUniversities",
  tags: ["institutions"],
  method: "get",
  path: "/universities",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: z.array(universitySchema) },
  },
});

export const listFacultiesByUniversityContract = defineContract({
  operationId: "institutionListFacultiesByUniversity",
  tags: ["institutions"],
  method: "get",
  path: "/universities/:univId/faculties",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: universityIdParamSchema },
  responses: {
    200: { json: z.array(facultySchema) },
    400: { json: errorEnvelopeSchema },
  },
});

export const listDepartmentsByFacultyContract = defineContract({
  operationId: "institutionListDepartmentsByFaculty",
  tags: ["institutions"],
  method: "get",
  path: "/faculties/:facId/departments",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: facultyIdParamSchema },
  responses: {
    200: { json: z.array(departmentSchema) },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
  },
});

export const listChairsByDepartmentContract = defineContract({
  operationId: "institutionListChairsByDepartment",
  tags: ["institutions"],
  method: "get",
  path: "/departments/:deptId/chairs",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: departmentIdParamSchema },
  responses: {
    200: { json: z.array(chairSchema) },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
  },
});

export const listStudyProgramsByFacultyContract = defineContract({
  operationId: "institutionListStudyProgramsByFaculty",
  tags: ["institutions"],
  method: "get",
  path: "/faculties/:facId/study-programs",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: facultyIdParamSchema },
  responses: {
    200: { json: z.array(studyProgramSchema) },
    400: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const institutionContractManifest = defineContractRouter({
  prefix: "/institutions",
  routes: [
    listUniversitiesContract,
    listFacultiesByUniversityContract,
    listDepartmentsByFacultyContract,
    listChairsByDepartmentContract,
    listStudyProgramsByFacultyContract,
  ],
});
