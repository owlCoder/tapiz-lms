import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { facultySchema, universitySchema } from "../institution/institutionResponses";
import {
  activateSchema,
  createFacultyManagerSchema,
  createUniversitySchema,
  facultiesByUniversityQuerySchema,
  facultyIdParamSchema,
  idParamSchema,
  pagedEntityQuerySchema,
  studentPagedQuerySchema,
  updateFacultyManagerSchema,
  updateInstitutionSchema,
  updateStudentFacultySchema,
  updateUniversitySchema,
  uploadFacultyLogoSchema,
} from "../../schemas/admin/adminSchemas";
import {
  assistantPageResultSchema,
  assistantSchema,
  facultyManagerListSchema,
  facultyManagerSchema,
  resetFacultyManagerPasswordResultSchema,
  studentPageResultSchema,
} from "./adminUserResponses";

/** All admin-user routes are `super_admin`-only — mirrors `adminRoutes.ts`'s `r.use("*", authorize("super_admin"))`. */
const adminUserSecurity = { type: "bearer" as const, roles: ["super_admin" as const] };

const messageResultSchema = z.object({ message: z.string() });

// ── Faculty managers (adminManagerRoutes.ts) ────────────────────────────────

export const adminUserListManagersContract = defineContract({
  operationId: "adminUserListManagers",
  tags: ["admin-user"],
  method: "get",
  path: "/faculty-managers",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: facultyManagerListSchema },
  }, [401, 403, 500]),
});

export const adminUserGetManagersByFacultyContract = defineContract({
  operationId: "adminUserGetManagersByFaculty",
  tags: ["admin-user"],
  method: "get",
  path: "/faculties/:facId/managers",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: facultyIdParamSchema },
  responses: withErrors({
    200: { json: facultyManagerListSchema },
  }, [400, 401, 403, 500]),
});

export const adminUserCreateManagerContract = defineContract({
  operationId: "adminUserCreateManager",
  tags: ["admin-user"],
  method: "post",
  path: "/faculty-managers",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createFacultyManagerSchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: facultyManagerSchema },
  }, [400, 401, 403, 500]),
});

export const adminUserUpdateManagerContract = defineContract({
  operationId: "adminUserUpdateManager",
  tags: ["admin-user"],
  method: "patch",
  path: "/faculty-managers/:id",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema, body: updateFacultyManagerSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

/**
 * Registered before `adminUserUpdateManagerContract`-adjacent `/:id` routes matter only for
 * router array order, not for path collisions here (this literal `/activate` suffix segment
 * doesn't clash with the bare `/:id` PATCH). Kept next to it for readability.
 */
export const adminUserActivateManagerContract = defineContract({
  operationId: "adminUserActivateManager",
  tags: ["admin-user"],
  method: "patch",
  path: "/faculty-managers/:id/activate",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema, body: activateSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const adminUserResetManagerPasswordContract = defineContract({
  operationId: "adminUserResetManagerPassword",
  tags: ["admin-user"],
  method: "post",
  path: "/faculty-managers/:id/reset-password",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: withErrors({
    200: { json: resetFacultyManagerPasswordResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const adminUserDeleteManagerContract = defineContract({
  operationId: "adminUserDeleteManager",
  tags: ["admin-user"],
  method: "delete",
  path: "/faculty-managers/:id",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

// ── Assistants (adminAssistantRoutes.ts) ────────────────────────────────────

export const adminUserListAssistantsContract = defineContract({
  operationId: "adminUserListAssistants",
  tags: ["admin-user"],
  method: "get",
  path: "/assistants",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: pagedEntityQuerySchema },
  responses: withErrors({
    200: { json: assistantPageResultSchema },
  }, [400, 401, 403, 500]),
});

export const adminUserGetAssistantContract = defineContract({
  operationId: "adminUserGetAssistant",
  tags: ["admin-user"],
  method: "get",
  path: "/assistants/:id",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: withErrors({
    200: { json: assistantSchema },
  }, [400, 401, 403, 404, 500]),
});

export const adminUserUpdateAssistantInstitutionContract = defineContract({
  operationId: "adminUserUpdateAssistantInstitution",
  tags: ["admin-user"],
  method: "patch",
  path: "/assistants/:id/institution",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema, body: updateInstitutionSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const adminUserActivateAssistantContract = defineContract({
  operationId: "adminUserActivateAssistant",
  tags: ["admin-user"],
  method: "patch",
  path: "/assistants/:id/activate",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema, body: activateSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

// ── Students (adminStudentRoutes.ts) ────────────────────────────────────────

export const adminUserListStudentsContract = defineContract({
  operationId: "adminUserListStudents",
  tags: ["admin-user"],
  method: "get",
  path: "/students",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: studentPagedQuerySchema },
  responses: withErrors({
    200: { json: studentPageResultSchema },
  }, [400, 401, 403, 500]),
});

export const adminUserActivateStudentContract = defineContract({
  operationId: "adminUserActivateStudent",
  tags: ["admin-user"],
  method: "patch",
  path: "/students/:id/activate",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema, body: activateSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const adminUserUpdateStudentFacultyContract = defineContract({
  operationId: "adminUserUpdateStudentFaculty",
  tags: ["admin-user"],
  method: "patch",
  path: "/students/:id/faculty",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema, body: updateStudentFacultySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

// ── Faculty logo (adminFacultyLogoRoutes.ts) ────────────────────────────────

export const adminUserUploadFacultyLogoContract = defineContract({
  operationId: "adminUserUploadFacultyLogo",
  tags: ["admin-user"],
  method: "post",
  path: "/faculties/:id/logo",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema, body: uploadFacultyLogoSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: facultySchema },
  }, [400, 401, 403, 404, 500]),
});

export const adminUserDeleteFacultyLogoContract = defineContract({
  operationId: "adminUserDeleteFacultyLogo",
  tags: ["admin-user"],
  method: "delete",
  path: "/faculties/:id/logo",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: withErrors({
    200: { json: facultySchema },
  }, [400, 401, 403, 404, 500]),
});

// ── Universities & faculties (adminUniversityRoutes.ts) ─────────────────────
// Active legacy path still used by the web SDK's `adminService.{getUniversities,getUniversity,
// getFaculties,createUniversity,updateUniversity,deleteUniversity}` — distinct from the unrelated
// `/institutions/admin/*` contracts in `adminInstitutionContracts.ts`, which is a separate legacy
// surface with its own university/faculty CRUD. Only the duplicate `/faculties/:id/logo` routes
// that used to live in `adminUniversityRoutes.ts` are dropped here as shadowed dead code (the
// faculty-logo router above is mounted first in `adminRoutes.ts`, so those duplicates never ran).

export const adminUserListUniversitiesContract = defineContract({
  operationId: "adminUserListUniversities",
  tags: ["admin-user"],
  method: "get",
  path: "/universities",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: z.array(universitySchema) },
  }, [401, 403, 500]),
});

export const adminUserGetUniversityContract = defineContract({
  operationId: "adminUserGetUniversity",
  tags: ["admin-user"],
  method: "get",
  path: "/universities/:id",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: withErrors({
    200: { json: universitySchema.nullable() },
  }, [400, 401, 403, 500]),
});

export const adminUserCreateUniversityContract = defineContract({
  operationId: "adminUserCreateUniversity",
  tags: ["admin-user"],
  method: "post",
  path: "/universities",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createUniversitySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: universitySchema },
  }, [400, 401, 403, 500]),
});

export const adminUserUpdateUniversityContract = defineContract({
  operationId: "adminUserUpdateUniversity",
  tags: ["admin-user"],
  method: "patch",
  path: "/universities/:id",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema, body: updateUniversitySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: universitySchema },
  }, [400, 401, 403, 404, 500]),
});

export const adminUserDeleteUniversityContract = defineContract({
  operationId: "adminUserDeleteUniversity",
  tags: ["admin-user"],
  method: "delete",
  path: "/universities/:id",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: idParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const adminUserListFacultiesContract = defineContract({
  operationId: "adminUserListFaculties",
  tags: ["admin-user"],
  method: "get",
  path: "/faculties",
  security: adminUserSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: facultiesByUniversityQuerySchema },
  responses: withErrors({
    200: { json: z.array(facultySchema) },
  }, [400, 401, 403, 500]),
});

/**
 * Mounted at `/admin` (see `app.ts`'s `app.route("/admin", routers.admin)`). Combines the 7
 * previously-separate legacy routers (`adminManagerRoutes.ts`, `adminAssistantRoutes.ts`,
 * `adminStudentRoutes.ts`, `adminFacultyLogoRoutes.ts`, `adminUniversityRoutes.ts`) into one
 * contract manifest — all `super_admin`-only, all still `r.use("*", authorize("super_admin"))`
 * in the legacy composing router `adminRoutes.ts`.
 *
 * Faculty-logo routes are listed before the university routes' own `/faculties/...` routes so
 * that `/faculties/:id/logo` isn't accidentally shadowed — mirrors the legacy mount order in
 * `adminRoutes.ts` (`adminFacultyLogoRoutes` mounted before `adminUniversityRoutes`).
 */
export const adminUserContractManifest = defineContractRouter({
  prefix: "/admin",
  routes: [
    adminUserListManagersContract,
    adminUserGetManagersByFacultyContract,
    adminUserCreateManagerContract,
    adminUserUpdateManagerContract,
    adminUserActivateManagerContract,
    adminUserResetManagerPasswordContract,
    adminUserDeleteManagerContract,
    adminUserListAssistantsContract,
    adminUserGetAssistantContract,
    adminUserUpdateAssistantInstitutionContract,
    adminUserActivateAssistantContract,
    adminUserListStudentsContract,
    adminUserActivateStudentContract,
    adminUserUpdateStudentFacultyContract,
    adminUserUploadFacultyLogoContract,
    adminUserDeleteFacultyLogoContract,
    adminUserListUniversitiesContract,
    adminUserGetUniversityContract,
    adminUserCreateUniversityContract,
    adminUserUpdateUniversityContract,
    adminUserDeleteUniversityContract,
    adminUserListFacultiesContract,
  ],
});
