import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  activateSchema,
  assignAssistantSchema,
  assignSubjectDepartmentSchema,
  createAssistantSchema,
  createChairSchema,
  createDepartmentSchema,
  createStudyProgramSchema,
  updateStudyProgramSchema,
  departmentIdParamSchema,
  getDepartmentSubjectsQuerySchema,
  idParamSchema,
  studyProgramActivateSchema,
  unassignAssistantSchema,
  updateAssistantSchema,
  updateChairSchema,
  updateDepartmentSchema,
} from "../../schemas/faculty-manager/facultyManagerSchemas";
import {
  assistantDetailSchema,
  assistantListItemSchema,
  chairSchema,
  departmentSchema,
  departmentComparisonRowSchema,
  departmentSubjectItemSchema,
  assistantWorkloadKpiSchema,
  facultyHealthScoreSchema,
  facultyKpiSummarySchema,
  facultyManagerProfileSchema,
  messageOnlyResultSchema,
  studentListItemSchema,
  studentSchema,
  studyProgramSchema,
} from "./facultyManagerResponses";
import { subjectListSchema } from "../subject/subjectResponses";

const commonErrorResponses = {
  400: { json: errorEnvelopeSchema },
  401: { json: errorEnvelopeSchema },
  403: { json: errorEnvelopeSchema },
  500: { json: errorEnvelopeSchema },
} as const;

// ── Profile ─────────────────────────────────────────────────────────────────

export const fmGetProfileContract = defineContract({
  operationId: "fmGetProfile",
  tags: ["faculty-manager"],
  method: "get",
  path: "/me",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: facultyManagerProfileSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

// ── Departments ─────────────────────────────────────────────────────────────

export const fmGetDepartmentsContract = defineContract({
  operationId: "fmGetDepartments",
  tags: ["faculty-manager"],
  method: "get",
  path: "/departments",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: z.array(departmentSchema) },
    ...commonErrorResponses,
  },
});

export const fmCreateDepartmentContract = defineContract({
  operationId: "fmCreateDepartment",
  tags: ["faculty-manager"],
  method: "post",
  path: "/departments",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createDepartmentSchema, contentType: "application/json" },
  responses: {
    201: { json: departmentSchema },
    ...commonErrorResponses,
  },
});

export const fmUpdateDepartmentContract = defineContract({
  operationId: "fmUpdateDepartment",
  tags: ["faculty-manager"],
  method: "patch",
  path: "/departments/:id",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: updateDepartmentSchema, contentType: "application/json" },
  responses: {
    200: { json: departmentSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmDeleteDepartmentContract = defineContract({
  operationId: "fmDeleteDepartment",
  tags: ["faculty-manager"],
  method: "delete",
  path: "/departments/:id",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema },
  responses: {
    200: { json: messageOnlyResultSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

// ── Chairs ──────────────────────────────────────────────────────────────────

export const fmGetChairsContract = defineContract({
  operationId: "fmGetChairs",
  tags: ["faculty-manager"],
  method: "get",
  path: "/departments/:deptId/chairs",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: departmentIdParamSchema },
  responses: {
    200: { json: z.array(chairSchema) },
    ...commonErrorResponses,
  },
});

export const fmCreateChairContract = defineContract({
  operationId: "fmCreateChair",
  tags: ["faculty-manager"],
  method: "post",
  path: "/chairs",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createChairSchema, contentType: "application/json" },
  responses: {
    201: { json: chairSchema },
    ...commonErrorResponses,
  },
});

export const fmUpdateChairContract = defineContract({
  operationId: "fmUpdateChair",
  tags: ["faculty-manager"],
  method: "patch",
  path: "/chairs/:id",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: updateChairSchema, contentType: "application/json" },
  responses: {
    200: { json: chairSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmDeleteChairContract = defineContract({
  operationId: "fmDeleteChair",
  tags: ["faculty-manager"],
  method: "delete",
  path: "/chairs/:id",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema },
  responses: {
    200: { json: messageOnlyResultSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmAssignAssistantToChairContract = defineContract({
  operationId: "fmAssignAssistantToChair",
  tags: ["faculty-manager"],
  method: "post",
  path: "/chairs/:id/assign-assistant",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: assignAssistantSchema, contentType: "application/json" },
  responses: {
    200: { json: messageOnlyResultSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmUnassignAssistantFromChairContract = defineContract({
  operationId: "fmUnassignAssistantFromChair",
  tags: ["faculty-manager"],
  method: "post",
  path: "/chairs/:id/unassign-assistant",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: unassignAssistantSchema, contentType: "application/json" },
  responses: {
    200: { json: messageOnlyResultSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

// ── Subjects (department assignment) ─────────────────────────────────────────
// Subject CRUD itself stays assistant-owned (`subject` domain) — these two routes only let
// the FM view/assign a subject's department link, for the cross-department analytics feature.

export const fmGetDepartmentSubjectsContract = defineContract({
  operationId: "fmGetDepartmentSubjects",
  tags: ["faculty-manager"],
  method: "get",
  path: "/subjects",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { query: getDepartmentSubjectsQuerySchema },
  responses: {
    200: { json: z.array(departmentSubjectItemSchema) },
    ...commonErrorResponses,
  },
});

export const fmAssignSubjectDepartmentContract = defineContract({
  operationId: "fmAssignSubjectDepartment",
  tags: ["faculty-manager"],
  method: "patch",
  path: "/subjects/:id/department",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: assignSubjectDepartmentSchema, contentType: "application/json" },
  responses: {
    200: { json: messageOnlyResultSchema },
    ...commonErrorResponses,
  },
});

// ── Assistants ──────────────────────────────────────────────────────────────

export const fmGetAssistantsContract = defineContract({
  operationId: "fmGetAssistants",
  tags: ["faculty-manager"],
  method: "get",
  path: "/assistants",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: z.array(assistantListItemSchema) },
    ...commonErrorResponses,
  },
});

export const fmGetAssistantByIdContract = defineContract({
  operationId: "fmGetAssistantById",
  tags: ["faculty-manager"],
  method: "get",
  path: "/assistants/:id",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema },
  responses: {
    200: { json: assistantDetailSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

/** Staff-directory reverse lookup: subjects/sections a given assistant covers. */
export const fmGetAssistantSubjectsContract = defineContract({
  operationId: "fmGetAssistantSubjects",
  tags: ["faculty-manager"],
  method: "get",
  path: "/assistants/:id/subjects",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema },
  responses: {
    200: { json: subjectListSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmCreateAssistantContract = defineContract({
  operationId: "fmCreateAssistant",
  tags: ["faculty-manager"],
  method: "post",
  path: "/assistants",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createAssistantSchema, contentType: "application/json" },
  responses: {
    201: { json: assistantDetailSchema },
    409: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmUpdateAssistantContract = defineContract({
  operationId: "fmUpdateAssistant",
  tags: ["faculty-manager"],
  method: "patch",
  path: "/assistants/:id",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: updateAssistantSchema, contentType: "application/json" },
  responses: {
    200: { json: messageOnlyResultSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmActivateAssistantContract = defineContract({
  operationId: "fmActivateAssistant",
  tags: ["faculty-manager"],
  method: "patch",
  path: "/assistants/:id/activate",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: activateSchema, contentType: "application/json" },
  responses: {
    200: { json: messageOnlyResultSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

// ── Students ────────────────────────────────────────────────────────────────

export const fmGetStudentsContract = defineContract({
  operationId: "fmGetStudents",
  tags: ["faculty-manager"],
  method: "get",
  path: "/students",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: z.array(studentListItemSchema) },
    ...commonErrorResponses,
  },
});

export const fmGetPendingStudentsContract = defineContract({
  operationId: "fmGetPendingStudents",
  tags: ["faculty-manager"],
  method: "get",
  path: "/students/pending",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: z.array(studentListItemSchema) },
    ...commonErrorResponses,
  },
});

export const fmGetStudentByIdContract = defineContract({
  operationId: "fmGetStudentById",
  tags: ["faculty-manager"],
  method: "get",
  path: "/students/:id",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema },
  responses: {
    200: { json: studentSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmActivateStudentContract = defineContract({
  operationId: "fmActivateStudent",
  tags: ["faculty-manager"],
  method: "patch",
  path: "/students/:id/activate",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: activateSchema, contentType: "application/json" },
  responses: {
    200: { json: messageOnlyResultSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmApproveStudentContract = defineContract({
  operationId: "fmApproveStudent",
  tags: ["faculty-manager"],
  method: "patch",
  path: "/students/:id/approve",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema },
  responses: {
    200: { json: messageOnlyResultSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

// ── Study programs ────────────────────────────────────────────────────────────

export const fmGetStudyProgramsContract = defineContract({
  operationId: "fmGetStudyPrograms",
  tags: ["faculty-manager"],
  method: "get",
  path: "/study-programs",
  // Read-only, non-sensitive reference data (name/shortName) — assistants need this to pick a
  // subject's study program (SubjectForm.tsx) even though they can't create/edit programs.
  security: { type: "bearer", roles: ["faculty_manager", "assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: z.array(studyProgramSchema) },
    ...commonErrorResponses,
  },
});

export const fmCreateStudyProgramContract = defineContract({
  operationId: "fmCreateStudyProgram",
  tags: ["faculty-manager"],
  method: "post",
  path: "/study-programs",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createStudyProgramSchema, contentType: "application/json" },
  responses: {
    201: { json: studyProgramSchema },
    ...commonErrorResponses,
  },
});

export const fmUpdateStudyProgramContract = defineContract({
  operationId: "fmUpdateStudyProgram",
  tags: ["faculty-manager"],
  method: "patch",
  path: "/study-programs/:id",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: updateStudyProgramSchema, contentType: "application/json" },
  responses: {
    200: { json: studyProgramSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

export const fmSetStudyProgramActiveContract = defineContract({
  operationId: "fmSetStudyProgramActive",
  tags: ["faculty-manager"],
  method: "patch",
  path: "/study-programs/:id/activate",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, body: studyProgramActivateSchema, contentType: "application/json" },
  responses: {
    200: { json: studyProgramSchema },
    404: { json: errorEnvelopeSchema },
    ...commonErrorResponses,
  },
});

// ── Analytics ─────────────────────────────────────────────────────────────────
// NOTE: owned by faculty-manager's own router (facultyManagerRoutes.ts), not a separate
// "analytics" domain — mounted here, not under any analytics contract manifest.

export const fmGetAnalyticsKpiContract = defineContract({
  operationId: "fmGetAnalyticsKpi",
  tags: ["faculty-manager"],
  method: "get",
  path: "/analytics/kpi",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: facultyKpiSummarySchema },
    ...commonErrorResponses,
  },
});

/**
 * Institution Health Score — single 0-100 composite + green/yellow/red band, built from a
 * deterministic weighted average of attendance/grades/activity/license-utilization sub-scores.
 * See `FacultyAnalyticsRepository.getHealthScore` for the exact formula/weights/thresholds.
 */
export const fmGetHealthScoreContract = defineContract({
  operationId: "fmGetHealthScore",
  tags: ["faculty-manager"],
  method: "get",
  path: "/analytics/health-score",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: facultyHealthScoreSchema },
    ...commonErrorResponses,
  },
});

/** Per-assistant workload breakdown (subjects/sessions/students covered) for the staff-directory view. */
export const fmGetAssistantWorkloadContract = defineContract({
  operationId: "fmGetAssistantWorkload",
  tags: ["faculty-manager"],
  method: "get",
  path: "/analytics/assistant-workload",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: z.array(assistantWorkloadKpiSchema) },
    ...commonErrorResponses,
  },
});

/**
 * Cross-department analytics comparison: one row per department in the faculty plus a synthetic
 * "Unassigned" row, each with subject/assistant/student counts and avg attendance/grade KPIs.
 * See `FacultyAnalyticsRepository.getDepartmentComparison` for the exact grouping/SQL.
 */
export const fmGetDepartmentAnalyticsContract = defineContract({
  operationId: "fmGetDepartmentAnalytics",
  tags: ["faculty-manager"],
  method: "get",
  path: "/analytics/departments",
  security: { type: "bearer", roles: ["faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: z.array(departmentComparisonRowSchema) },
    ...commonErrorResponses,
  },
});

// ── Per-sub-router manifests ─────────────────────────────────────────────────
// The handwritten faculty-manager router was already split into 4 sub-router files
// (department/chair, assistant, student, study-program) plus the top-level profile+analytics
// routes, each mounted via `r.route("/", createFmXxxRouter(...))`. `mountContractRouter` requires
// a full handler map per manifest, so each sub-router gets its own manifest + own
// `mountContractRouter` call (same as every other migrated domain), rather than one combined
// manifest that would force a single 25-handler god-file. `prefix` is identical (`/faculty-manager`)
// on all five — they all mount under the same parent path, matching today's `r.route("/", ...)`.

export const facultyManagerCoreContractManifest = defineContractRouter({
  prefix: "/faculty-manager",
  routes: [
    fmGetProfileContract,
    fmGetAnalyticsKpiContract,
    fmGetHealthScoreContract,
    fmGetAssistantWorkloadContract,
    fmGetDepartmentAnalyticsContract,
  ],
});

export const fmDepartmentContractManifest = defineContractRouter({
  prefix: "/faculty-manager",
  routes: [
    fmGetDepartmentsContract,
    fmCreateDepartmentContract,
    fmUpdateDepartmentContract,
    fmDeleteDepartmentContract,
    fmGetChairsContract,
    fmCreateChairContract,
    fmUpdateChairContract,
    fmDeleteChairContract,
    fmAssignAssistantToChairContract,
    fmUnassignAssistantFromChairContract,
    fmGetDepartmentSubjectsContract,
    fmAssignSubjectDepartmentContract,
  ],
});

export const fmAssistantContractManifest = defineContractRouter({
  prefix: "/faculty-manager",
  routes: [
    fmGetAssistantsContract,
    fmGetAssistantByIdContract,
    fmGetAssistantSubjectsContract,
    fmCreateAssistantContract,
    fmUpdateAssistantContract,
    fmActivateAssistantContract,
  ],
});

export const fmStudentContractManifest = defineContractRouter({
  prefix: "/faculty-manager",
  routes: [
    fmGetStudentsContract,
    fmGetPendingStudentsContract,
    fmGetStudentByIdContract,
    fmActivateStudentContract,
    fmApproveStudentContract,
  ],
});

export const fmStudyProgramContractManifest = defineContractRouter({
  prefix: "/faculty-manager",
  // `/study-programs/:id/activate` is registered before the broader `/study-programs/:id`
  // so the literal `activate` segment always wins the match.
  routes: [
    fmGetStudyProgramsContract,
    fmCreateStudyProgramContract,
    fmSetStudyProgramActiveContract,
    fmUpdateStudyProgramContract,
  ],
});

/** Convenience aggregate (test-only / introspection) — NOT mounted as a single router; see the 5 manifests above for actual mounting. */
export const facultyManagerAllContracts = [
  ...facultyManagerCoreContractManifest.routes,
  ...fmDepartmentContractManifest.routes,
  ...fmAssistantContractManifest.routes,
  ...fmStudentContractManifest.routes,
  ...fmStudyProgramContractManifest.routes,
];
