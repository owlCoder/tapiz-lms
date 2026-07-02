import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  chairSchema,
  departmentSchema,
  facultySchema,
  universitySchema,
} from "../institution/institutionResponses";
import {
  createChairBodySchema,
  createDepartmentBodySchema,
  createFacultyBodySchema,
  createUniversityBodySchema,
  departmentIdParamSchema,
  entityIdParamSchema,
  facultyIdParamSchema,
  updateChairBodySchema,
  updateDepartmentBodySchema,
  updateFacultyBodySchema,
  updateUniversityBodySchema,
} from "../../schemas/institutionSchemas";
import { adminInstitutionMessageResultSchema } from "./adminInstitutionResponses";

/**
 * All routes here mirror `adminInstitutionRoutes.ts` (mounted at `/institutions/admin` by
 * `institutionRoutes.ts`) — `super_admin`-only, identical to the legacy router's
 * `r.use("/*", authenticate, authorize("super_admin"))`.
 */
const adminInstitutionSecurity = { type: "bearer" as const, roles: ["super_admin" as const] };

// ── Universities (adminUniversityManagementRoutes.ts) ──────────────────────────

export const adminInstitutionCreateUniversityContract = defineContract({
  operationId: "adminInstitutionCreateUniversity",
  tags: ["admin", "institutions"],
  method: "post",
  path: "/universities",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createUniversityBodySchema, contentType: "application/json" },
  responses: {
    201: { json: universitySchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionUpdateUniversityContract = defineContract({
  operationId: "adminInstitutionUpdateUniversity",
  tags: ["admin", "institutions"],
  method: "patch",
  path: "/universities/:id",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema, body: updateUniversityBodySchema, contentType: "application/json" },
  responses: {
    200: { json: universitySchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Mirrors the legacy handler: manual license editing was retired in favor of `/admin/licenses`,
 * so this endpoint always returns 410 with a fixed redirect-hint message, ignoring its body.
 */
export const adminInstitutionSetUniversityLicenseContract = defineContract({
  operationId: "adminInstitutionSetUniversityLicense",
  tags: ["admin", "institutions"],
  method: "patch",
  path: "/universities/:id/license",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema },
  responses: {
    410: { json: adminInstitutionMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionDeleteUniversityContract = defineContract({
  operationId: "adminInstitutionDeleteUniversity",
  tags: ["admin", "institutions"],
  method: "delete",
  path: "/universities/:id",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema },
  responses: {
    200: { json: adminInstitutionMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Faculties (adminFacultyManagementRoutes.ts) ─────────────────────────────────

export const adminInstitutionCreateFacultyContract = defineContract({
  operationId: "adminInstitutionCreateFaculty",
  tags: ["admin", "institutions"],
  method: "post",
  path: "/faculties",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createFacultyBodySchema, contentType: "application/json" },
  responses: {
    201: { json: facultySchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionUpdateFacultyContract = defineContract({
  operationId: "adminInstitutionUpdateFaculty",
  tags: ["admin", "institutions"],
  method: "patch",
  path: "/faculties/:id",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema, body: updateFacultyBodySchema, contentType: "application/json" },
  responses: {
    200: { json: facultySchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** Mirrors the legacy handler: same retired-license 410 as the university equivalent above. */
export const adminInstitutionSetFacultyLicenseContract = defineContract({
  operationId: "adminInstitutionSetFacultyLicense",
  tags: ["admin", "institutions"],
  method: "patch",
  path: "/faculties/:id/license",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema },
  responses: {
    410: { json: adminInstitutionMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionDeleteFacultyContract = defineContract({
  operationId: "adminInstitutionDeleteFaculty",
  tags: ["admin", "institutions"],
  method: "delete",
  path: "/faculties/:id",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema },
  responses: {
    200: { json: adminInstitutionMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Departments (adminDepartmentManagementRoutes.ts) ────────────────────────────

export const adminInstitutionListDepartmentsByFacultyContract = defineContract({
  operationId: "adminInstitutionListDepartmentsByFaculty",
  tags: ["admin", "institutions"],
  method: "get",
  path: "/faculties/:facId/departments",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: facultyIdParamSchema },
  responses: {
    200: { json: departmentSchema.array() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionCreateDepartmentContract = defineContract({
  operationId: "adminInstitutionCreateDepartment",
  tags: ["admin", "institutions"],
  method: "post",
  path: "/departments",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createDepartmentBodySchema, contentType: "application/json" },
  responses: {
    201: { json: departmentSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionUpdateDepartmentContract = defineContract({
  operationId: "adminInstitutionUpdateDepartment",
  tags: ["admin", "institutions"],
  method: "patch",
  path: "/departments/:id",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema, body: updateDepartmentBodySchema, contentType: "application/json" },
  responses: {
    200: { json: departmentSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionDeleteDepartmentContract = defineContract({
  operationId: "adminInstitutionDeleteDepartment",
  tags: ["admin", "institutions"],
  method: "delete",
  path: "/departments/:id",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema },
  responses: {
    200: { json: adminInstitutionMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Chairs (adminChairManagementRoutes.ts) ──────────────────────────────────────

export const adminInstitutionListChairsByDepartmentContract = defineContract({
  operationId: "adminInstitutionListChairsByDepartment",
  tags: ["admin", "institutions"],
  method: "get",
  path: "/departments/:deptId/chairs",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: departmentIdParamSchema },
  responses: {
    200: { json: chairSchema.array() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionCreateChairContract = defineContract({
  operationId: "adminInstitutionCreateChair",
  tags: ["admin", "institutions"],
  method: "post",
  path: "/chairs",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createChairBodySchema, contentType: "application/json" },
  responses: {
    201: { json: chairSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionUpdateChairContract = defineContract({
  operationId: "adminInstitutionUpdateChair",
  tags: ["admin", "institutions"],
  method: "patch",
  path: "/chairs/:id",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema, body: updateChairBodySchema, contentType: "application/json" },
  responses: {
    200: { json: chairSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const adminInstitutionDeleteChairContract = defineContract({
  operationId: "adminInstitutionDeleteChair",
  tags: ["admin", "institutions"],
  method: "delete",
  path: "/chairs/:id",
  security: adminInstitutionSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entityIdParamSchema },
  responses: {
    200: { json: adminInstitutionMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Mounted at `/institutions/admin` by `institutionRoutes.ts` — `manifest.prefix` documents the
 * full path for `buildOpenApiDocument` (NOT used here to register routes; see `mountContractRouter`).
 */
export const adminInstitutionContractManifest = defineContractRouter({
  prefix: "/institutions/admin",
  routes: [
    adminInstitutionCreateUniversityContract,
    adminInstitutionUpdateUniversityContract,
    adminInstitutionSetUniversityLicenseContract,
    adminInstitutionDeleteUniversityContract,
    adminInstitutionCreateFacultyContract,
    adminInstitutionUpdateFacultyContract,
    adminInstitutionSetFacultyLicenseContract,
    adminInstitutionDeleteFacultyContract,
    adminInstitutionListDepartmentsByFacultyContract,
    adminInstitutionCreateDepartmentContract,
    adminInstitutionUpdateDepartmentContract,
    adminInstitutionDeleteDepartmentContract,
    adminInstitutionListChairsByDepartmentContract,
    adminInstitutionCreateChairContract,
    adminInstitutionUpdateChairContract,
    adminInstitutionDeleteChairContract,
  ],
});
