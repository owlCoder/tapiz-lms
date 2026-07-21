import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema, successEnvelopeSchema } from "../envelopes";
import {
  createSubjectSchema, createSubjectFromTemplateSchema, updateSubjectSchema, reorderSchema,
  enrollStudentSchema, enrollStudentsBulkSchema, addAssistantSchema, enrollByCodeSchema,
  subjectIdParamSchema, idParamSchema, subjectStudentParamSchema,
  subjectAssistantParamSchema, availableStudentsQuerySchema, enrolledStudentsQuerySchema,
} from "../../schemas/subjectSchemas";
import {
  subjectListSchema, subjectSchema, subjectStudentEnrollmentListSchema,
  availableStudentsPageSchema, enrolledStudentsPageSchema, subjectAssistantDtoListSchema, subjectMessageSchema,
  subjectStorageUsageSchema, subjectFromTemplateResultSchema, subjectEnrollCodeSchema,
} from "./subjectResponses";

export const subjectGetAllContract = defineContract({
  operationId: "subjectGetAll",
  tags: ["subjects"],
  method: "get",
  path: "/",
  // Legacy handler had only `authenticate` (no `authorize(...)`) — any authenticated role.
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: subjectListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectGetAvailableStudentsContract = defineContract({
  operationId: "subjectGetAvailableStudents",
  tags: ["subjects"],
  method: "get",
  path: "/:subjectId/available-students",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: subjectIdParamSchema, query: availableStudentsQuerySchema },
  responses: {
    200: { json: availableStudentsPageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectGetMyContract = defineContract({
  operationId: "subjectGetMy",
  tags: ["subjects"],
  method: "get",
  path: "/my",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: subjectListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectGetMyInactiveContract = defineContract({
  operationId: "subjectGetMyInactive",
  tags: ["subjects"],
  method: "get",
  path: "/my/inactive",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: subjectListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectGetEnrolledContract = defineContract({
  operationId: "subjectGetEnrolled",
  tags: ["subjects"],
  method: "get",
  path: "/enrolled",
  security: { type: "bearer", roles: ["student", "assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: subjectListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectGetBrowsableContract = defineContract({
  operationId: "subjectGetBrowsable",
  tags: ["subjects"],
  method: "get",
  path: "/browsable",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: subjectListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectSelfEnrollContract = defineContract({
  operationId: "subjectSelfEnroll",
  tags: ["subjects"],
  method: "post",
  path: "/:id/self-enroll",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: {
    200: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectSelfUnenrollContract = defineContract({
  operationId: "subjectSelfUnenroll",
  tags: ["subjects"],
  method: "delete",
  path: "/:id/self-enroll",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema },
  responses: {
    200: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectEnrollByCodeContract = defineContract({
  operationId: "subjectEnrollByCode",
  tags: ["subjects"],
  method: "post",
  path: "/enroll-by-code",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: enrollByCodeSchema, contentType: "application/json" },
  responses: {
    200: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectRegenerateEnrollCodeContract = defineContract({
  operationId: "subjectRegenerateEnrollCode",
  tags: ["subjects"],
  method: "post",
  path: "/:id/enroll-code",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: {
    200: { json: subjectEnrollCodeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectCreateContract = defineContract({
  operationId: "subjectCreate",
  tags: ["subjects"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createSubjectSchema, contentType: "application/json" },
  responses: {
    201: { json: subjectSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectCreateFromTemplateContract = defineContract({
  operationId: "subjectCreateFromTemplate",
  tags: ["subjects"],
  method: "post",
  path: "/from-template",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: createSubjectFromTemplateSchema, contentType: "application/json" },
  responses: {
    201: { json: subjectFromTemplateResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectReorderContract = defineContract({
  operationId: "subjectReorder",
  tags: ["subjects"],
  method: "patch",
  path: "/reorder",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: reorderSchema, contentType: "application/json" },
  responses: {
    200: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectActivateContract = defineContract({
  operationId: "subjectActivate",
  tags: ["subjects"],
  method: "patch",
  path: "/:id/activate",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: {
    200: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectUpdateContract = defineContract({
  operationId: "subjectUpdate",
  tags: ["subjects"],
  method: "patch",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateSubjectSchema, contentType: "application/json", params: idParamSchema },
  responses: {
    200: { json: subjectSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectDeactivateContract = defineContract({
  operationId: "subjectDeactivate",
  tags: ["subjects"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: {
    200: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectGetStudentsContract = defineContract({
  operationId: "subjectGetStudents",
  tags: ["subjects"],
  method: "get",
  path: "/:id/students",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: {
    200: { json: subjectStudentEnrollmentListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectGetStudentsPagedContract = defineContract({
  operationId: "subjectGetStudentsPaged",
  tags: ["subjects"],
  method: "get",
  path: "/:id/students/paged",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema, query: enrolledStudentsQuerySchema },
  responses: {
    200: { json: enrolledStudentsPageSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectEnrollStudentContract = defineContract({
  operationId: "subjectEnrollStudent",
  tags: ["subjects"],
  method: "post",
  path: "/:id/enroll",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: enrollStudentSchema, contentType: "application/json", params: idParamSchema },
  responses: {
    200: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectEnrollStudentsBulkContract = defineContract({
  operationId: "subjectEnrollStudentsBulk",
  tags: ["subjects"],
  method: "post",
  path: "/:id/enroll-bulk",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: enrollStudentsBulkSchema, contentType: "application/json", params: idParamSchema },
  responses: {
    200: { json: successEnvelopeSchema({ enrolled: z.number(), duplicates: z.number() }) },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectUnenrollStudentContract = defineContract({
  operationId: "subjectUnenrollStudent",
  tags: ["subjects"],
  method: "delete",
  path: "/:id/enroll/:studentId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: subjectStudentParamSchema },
  responses: {
    200: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectGetAssistantsContract = defineContract({
  operationId: "subjectGetAssistants",
  tags: ["subjects"],
  method: "get",
  path: "/:id/assistants",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema },
  responses: {
    200: { json: subjectAssistantDtoListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectAddAssistantContract = defineContract({
  operationId: "subjectAddAssistant",
  tags: ["subjects"],
  method: "post",
  path: "/:id/assistants",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: addAssistantSchema, contentType: "application/json", params: idParamSchema },
  responses: {
    201: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectRemoveAssistantContract = defineContract({
  operationId: "subjectRemoveAssistant",
  tags: ["subjects"],
  method: "delete",
  path: "/:id/assistants/:assistantId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: subjectAssistantParamSchema },
  responses: {
    200: { json: subjectMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectGetStorageUsageContract = defineContract({
  operationId: "subjectGetStorageUsage",
  tags: ["subjects"],
  method: "get",
  path: "/:id/storage-usage",
  // Assistant needs it to be co-owner of the subject (enforced in the service, same as other
  // subject-scoped assistant routes) — super_admin can inspect any subject's usage.
  security: { type: "bearer", roles: ["assistant", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: idParamSchema },
  responses: {
    200: { json: subjectStorageUsageSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const subjectContractManifest = defineContractRouter({
  prefix: "/subjects",
  routes: [
    subjectGetAllContract,
    subjectGetAvailableStudentsContract,
    subjectGetMyContract,
    subjectGetMyInactiveContract,
    subjectGetEnrolledContract,
    subjectGetBrowsableContract,
    subjectSelfEnrollContract,
    subjectSelfUnenrollContract,
    subjectEnrollByCodeContract,
    subjectRegenerateEnrollCodeContract,
    subjectCreateContract,
    subjectCreateFromTemplateContract,
    subjectReorderContract,
    subjectActivateContract,
    subjectUpdateContract,
    subjectDeactivateContract,
    subjectGetStudentsContract,
    subjectGetStudentsPagedContract,
    subjectEnrollStudentContract,
    subjectEnrollStudentsBulkContract,
    subjectUnenrollStudentContract,
    subjectGetAssistantsContract,
    subjectAddAssistantContract,
    subjectRemoveAssistantContract,
    subjectGetStorageUsageContract,
  ],
});
