import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import type { IAdminService } from "../../../Domain/services/admin/IAdminService";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  adminUserActivateAssistantContract, adminUserActivateManagerContract, adminUserActivateStudentContract,
  adminUserContractManifest, adminUserCreateManagerContract, adminUserCreateUniversityContract,
  adminUserDeleteFacultyLogoContract, adminUserDeleteManagerContract, adminUserDeleteUniversityContract,
  adminUserGetAssistantContract, adminUserGetManagersByFacultyContract, adminUserGetUniversityContract,
  adminUserListAssistantsContract, adminUserListFacultiesContract, adminUserListManagersContract,
  adminUserListStudentsContract, adminUserListUniversitiesContract, adminUserResetManagerPasswordContract,
  adminUserUpdateAssistantInstitutionContract, adminUserUpdateManagerContract, adminUserUpdateStudentFacultyContract,
  adminUserUpdateUniversityContract, adminUserUploadFacultyLogoContract,
} from "../../contracts/adminUser/adminUserContracts";
import { respond } from "../../contracts/respond";

export function createAdminRouter(adminService: IAdminService, institutionService: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();

  mountContractRouter(r, adminUserContractManifest, {
    // ── Faculty managers ──────────────────────────────────────────────────
    adminUserListManagers: async (c) => {
      const result = await adminService.getAllFacultyManagers();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserListManagersContract, 200, result.value);
    },

    adminUserGetManagersByFaculty: async (c, { params }) => {
      const result = await adminService.getFacultyManagersByFaculty(params.facId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserGetManagersByFacultyContract, 200, result.value);
    },

    adminUserCreateManager: async (c, { body }) => {
      const result = await adminService.createFacultyManager(body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      const { passwordHash: _, ...safe } = result.value;
      await logRouteAudit(c, auditService, {
        facultyId: body.facultyId ?? null,
        action: "manager_created",
        entityType: "faculty_manager",
        entityId: safe.id,
      });
      return respond(c, adminUserCreateManagerContract, 201, safe);
    },

    adminUserUpdateManager: async (c, { params, body }) => {
      const result = await adminService.updateFacultyManager(params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserUpdateManagerContract, 200, { message: "Zaduženo lice fakulteta je ažurirano" });
    },

    adminUserActivateManager: async (c, { params, body }) => {
      const result = await adminService.updateFacultyManager(params.id, { isActive: body.isActive });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserActivateManagerContract, 200, { message: "Status zaduženog lica je ažuriran" });
    },

    adminUserResetManagerPassword: async (c, { params }) => {
      const result = await adminService.resetFacultyManagerPassword(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserResetManagerPasswordContract, 200, {
        message: "Lozinka je resetovana",
        temporaryPassword: result.value.temporaryPassword,
      });
    },

    adminUserDeleteManager: async (c, { params }) => {
      const result = await adminService.deleteFacultyManager(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: "manager_deleted",
        entityType: "faculty_manager",
        entityId: params.id,
      });
      return respond(c, adminUserDeleteManagerContract, 200, { message: "Zaduženo lice fakulteta je obrisano" });
    },

    // ── Assistants ────────────────────────────────────────────────────────
    adminUserListAssistants: async (c, { query }) => {
      const result = await adminService.getAllAssistantsPaged(
        { page: query.page, limit: query.limit },
        query.search,
        query.universityId,
        query.facultyId,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserListAssistantsContract, 200, result.value);
    },

    adminUserGetAssistant: async (c, { params }) => {
      const result = await adminService.getAssistantById(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserGetAssistantContract, 200, result.value);
    },

    adminUserUpdateAssistantInstitution: async (c, { params, body }) => {
      const result = await adminService.updateAssistantInstitution(params.id, {
        universityId: body.universityId ?? null,
        facultyId: body.facultyId ?? null,
        departmentId: body.departmentId ?? null,
        chairId: body.chairId ?? null,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: body.facultyId ?? null,
        action: "assistant_institution_changed",
        entityType: "assistant",
        entityId: params.id,
      });
      return respond(c, adminUserUpdateAssistantInstitutionContract, 200, { message: "Institucionalna veza ažurirana" });
    },

    adminUserActivateAssistant: async (c, { params, body }) => {
      const result = await adminService.activateAssistant(params.id, body.isActive);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: body.isActive ? "assistant_activated" : "assistant_deactivated",
        entityType: "assistant",
        entityId: params.id,
      });
      return respond(c, adminUserActivateAssistantContract, 200, { message: "Status asistenta ažuriran" });
    },

    // ── Students ──────────────────────────────────────────────────────────
    adminUserListStudents: async (c, { query }) => {
      const result = await adminService.getAllStudentsPaged(
        { page: query.page, limit: query.limit },
        query.search,
        query.universityId,
        query.facultyId,
        query.smer,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserListStudentsContract, 200, result.value);
    },

    adminUserActivateStudent: async (c, { params, body }) => {
      const result = await adminService.activateStudent(params.id, body.isActive);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: null,
        action: body.isActive ? "student_activated" : "student_deactivated",
        entityType: "student",
        entityId: params.id,
      });
      return respond(c, adminUserActivateStudentContract, 200, { message: "Status studenta ažuriran" });
    },

    adminUserUpdateStudentFaculty: async (c, { params, body }) => {
      const result = await adminService.updateStudentFaculty(params.id, body.universityId ?? null, body.facultyId ?? null);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId: body.facultyId ?? null,
        action: "student_faculty_changed",
        entityType: "student",
        entityId: params.id,
      });
      return respond(c, adminUserUpdateStudentFacultyContract, 200, { message: "Fakultet studenta promenjen. Prethodni podaci su obrisani." });
    },

    // ── Faculty logo ──────────────────────────────────────────────────────
    adminUserUploadFacultyLogo: async (c, { params, body }) => {
      const result = await institutionService.uploadFacultyLogo(params.id, body.logoBase64);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserUploadFacultyLogoContract, 200, result.value);
    },

    adminUserDeleteFacultyLogo: async (c, { params }) => {
      const result = await institutionService.deleteFacultyLogo(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserDeleteFacultyLogoContract, 200, result.value);
    },

    // ── Universities & faculties ──────────────────────────────────────────
    adminUserListUniversities: async (c) => {
      const result = await institutionService.getAllUniversities();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserListUniversitiesContract, 200, result.value);
    },

    adminUserGetUniversity: async (c, { params }) => {
      const result = await institutionService.getUniversityById(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserGetUniversityContract, 200, result.value);
    },

    adminUserCreateUniversity: async (c, { body }) => {
      const result = await institutionService.createUniversity({
        name: body.name, shortName: body.shortName, city: body.city ?? null,
        country: null, contactEmail: null, website: null, plan: "starter",
        licenseActive: null, licenseExpiresAt: null, licenseUpdatedAt: null, isActive: true,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, { facultyId: null, action: "university_created", entityType: "university", entityId: result.value.id });
      return respond(c, adminUserCreateUniversityContract, 201, result.value);
    },

    adminUserUpdateUniversity: async (c, { params, body }) => {
      const result = await institutionService.updateUniversity(params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserUpdateUniversityContract, 200, result.value);
    },

    adminUserDeleteUniversity: async (c, { params }) => {
      const result = await institutionService.deleteUniversity(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, { facultyId: null, action: "university_deleted", entityType: "university", entityId: params.id });
      return respond(c, adminUserDeleteUniversityContract, 200, { message: "Univerzitet obrisan" });
    },

    adminUserListFaculties: async (c, { query }) => {
      const result = await institutionService.getFacultiesByUniversity(query.universityId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, adminUserListFacultiesContract, 200, result.value);
    },
  });

  return r;
}
