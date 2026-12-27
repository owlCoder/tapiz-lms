import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  adminInstitutionArchiveChairContract,
  adminInstitutionArchiveDepartmentContract,
  adminInstitutionContractManifest,
  adminInstitutionCreateChairContract,
  adminInstitutionCreateDepartmentContract,
  adminInstitutionCreateFacultyContract,
  adminInstitutionCreateUniversityContract,
  adminInstitutionDeleteChairContract,
  adminInstitutionDeleteDepartmentContract,
  adminInstitutionDeleteFacultyContract,
  adminInstitutionDeleteUniversityContract,
  adminInstitutionListChairsByDepartmentContract,
  adminInstitutionListDepartmentsByFacultyContract,
  adminInstitutionUpdateChairContract,
  adminInstitutionUpdateDepartmentContract,
  adminInstitutionUpdateFacultyContract,
  adminInstitutionUpdateUniversityContract,
} from "../../contracts/admin/adminInstitutionContracts";

function changedFields(body: Record<string, unknown>): string {
  return JSON.stringify({ changedFields: Object.keys(body).sort() });
}

/**
 * `super_admin`-only institution CRUD, mounted at `/institutions/admin` by `institutionRoutes.ts`.
 * Migrated onto the RouteContract pattern (Phase 25): all auth/role checks now come from
 * `adminInstitutionContractManifest`'s `security: { type: "bearer", roles: ["super_admin"] }`,
 * matching the legacy `r.use("/*", authenticate, authorize("super_admin"))` exactly.
 *
 * Previously composed from four sub-routers (`adminUniversityManagementRoutes.ts`,
 * `adminFacultyManagementRoutes.ts`, `adminDepartmentManagementRoutes.ts`,
 * `adminChairManagementRoutes.ts`) — folded in here 1:1, those files are now unused.
 */
export function createAdminInstitutionRouter(svc: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();

  mountContractRouter(r, adminInstitutionContractManifest, {
    // ── Universities ──────────────────────────────────────────────────────────
    adminInstitutionCreateUniversity: async (c, { body }) => {
      const result = await svc.createUniversity({
        name: body.name,
        shortName: body.shortName,
        city: body.city ?? null,
        country: body.country ?? "Serbia",
        contactEmail: body.contactEmail ?? null,
        website: body.website ?? null,
        plan: body.plan ?? "starter",
        licenseActive: false,
        licenseExpiresAt: null,
        licenseUpdatedAt: null,
        isActive: true,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: "university_created",
        entityType: "university",
        entityId: result.value.id,
      });
      return respond(c, adminInstitutionCreateUniversityContract, 201, result.value);
    },

    adminInstitutionUpdateUniversity: async (c, { params, body }) => {
      const result = await svc.updateUniversity(params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: "university_updated",
        entityType: "university",
        entityId: params.id,
        meta: changedFields(body),
      });
      return respond(c, adminInstitutionUpdateUniversityContract, 200, result.value);
    },


    adminInstitutionDeleteUniversity: async (c, { params }) => {
      const result = await svc.deleteUniversity(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: "university_deleted",
        entityType: "university",
        entityId: params.id,
      });
      return respond(c, adminInstitutionDeleteUniversityContract, 200, { message: "Univerzitet obrisan" });
    },

    // ── Faculties ─────────────────────────────────────────────────────────────
    adminInstitutionCreateFaculty: async (c, { body }) => {
      const result = await svc.createFaculty({
        universityId: body.universityId,
        name: body.name,
        shortName: body.shortName,
        city: body.city ?? null,
        contactEmail: body.contactEmail ?? null,
        website: body.website ?? null,
        plan: body.plan ?? "starter",
        licenseActive: false,
        licenseExpiresAt: null,
        licenseUpdatedAt: null,
        isActive: true,
        logoUrl: null,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: result.value.id,
        action: "faculty_created",
        entityType: "faculty",
        entityId: result.value.id,
      });
      return respond(c, adminInstitutionCreateFacultyContract, 201, result.value);
    },

    adminInstitutionUpdateFaculty: async (c, { params, body }) => {
      const result = await svc.updateFaculty(params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: params.id,
        action: "faculty_updated",
        entityType: "faculty",
        entityId: params.id,
        meta: changedFields(body),
      });
      return respond(c, adminInstitutionUpdateFacultyContract, 200, result.value);
    },


    adminInstitutionDeleteFaculty: async (c, { params }) => {
      const result = await svc.deleteFaculty(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: params.id,
        action: "faculty_deleted",
        entityType: "faculty",
        entityId: params.id,
      });
      return respond(c, adminInstitutionDeleteFacultyContract, 200, { message: "Fakultet obrisan" });
    },

    // ── Departments ───────────────────────────────────────────────────────────
    adminInstitutionListDepartmentsByFaculty: async (c, { params }) => {
      const result = await svc.getDepartmentsByFaculty(params.facId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminInstitutionListDepartmentsByFacultyContract, 200, result.value);
    },

    adminInstitutionCreateDepartment: async (c, { body }) => {
      const result = await svc.createDepartment({
        facultyId: body.facultyId,
        name: body.name,
        shortName: body.shortName ?? null,
        isActive: true,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: body.facultyId,
        action: "department_created",
        entityType: "department",
        entityId: result.value.id,
      });
      return respond(c, adminInstitutionCreateDepartmentContract, 201, result.value);
    },

    adminInstitutionUpdateDepartment: async (c, { params, body }) => {
      const result = await svc.updateDepartment(params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: "department_updated",
        entityType: "department",
        entityId: params.id,
        meta: changedFields(body),
      });
      return respond(c, adminInstitutionUpdateDepartmentContract, 200, result.value);
    },

    adminInstitutionDeleteDepartment: async (c, { params }) => {
      const result = await svc.deleteDepartment(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: "department_archived",
        entityType: "department",
        entityId: params.id,
      });
      return respond(c, adminInstitutionDeleteDepartmentContract, 200, { message: "Departman obrisan" });
    },

    // ── Chairs ────────────────────────────────────────────────────────────────
    adminInstitutionListChairsByDepartment: async (c, { params }) => {
      const result = await svc.getChairsByDepartment(params.deptId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminInstitutionListChairsByDepartmentContract, 200, result.value);
    },

    adminInstitutionCreateChair: async (c, { body }) => {
      const result = await svc.createChair({
        departmentId: body.departmentId,
        name: body.name,
        shortName: body.shortName ?? null,
        isActive: true,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: "chair_created",
        entityType: "chair",
        entityId: result.value.id,
      });
      return respond(c, adminInstitutionCreateChairContract, 201, result.value);
    },

    adminInstitutionUpdateChair: async (c, { params, body }) => {
      const result = await svc.updateChair(params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: "chair_updated",
        entityType: "chair",
        entityId: params.id,
        meta: changedFields(body),
      });
      return respond(c, adminInstitutionUpdateChairContract, 200, result.value);
    },

    adminInstitutionDeleteChair: async (c, { params }) => {
      const result = await svc.deleteChair(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: "chair_archived",
        entityType: "chair",
        entityId: params.id,
      });
      return respond(c, adminInstitutionDeleteChairContract, 200, { message: "Katedra obrisana" });
    },

    // ── Archiving ─────────────────────────────────────────────────────────────
    adminInstitutionArchiveDepartment: async (c, { params, body }) => {
      const result = await svc.updateDepartment(params.id, { isActive: body.isActive });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: result.value.facultyId,
        action: body.isActive ? "department_updated" : "department_archived",
        entityType: "department",
        entityId: params.id,
      });
      return respond(c, adminInstitutionArchiveDepartmentContract, 200, result.value);
    },

    adminInstitutionArchiveChair: async (c, { params, body }) => {
      const result = await svc.updateChair(params.id, { isActive: body.isActive });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: body.isActive ? "chair_updated" : "chair_archived",
        entityType: "chair",
        entityId: params.id,
      });
      return respond(c, adminInstitutionArchiveChairContract, 200, result.value);
    },
  });

  return r;
}
