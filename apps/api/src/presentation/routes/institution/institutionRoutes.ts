import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  institutionContractManifest,
  listChairsByDepartmentContract,
  listDepartmentsByFacultyContract,
  listFacultiesByUniversityContract,
  listStudyProgramsByFacultyContract,
  listUniversitiesContract,
} from "../../contracts/institution/institutionContracts";
import { createAdminInstitutionRouter } from "../admin/adminInstitutionRoutes";

export function createInstitutionRouter(institutionService: IInstitutionService, studyProgramRepo?: IStudyProgramRepository, auditService?: IAuditService): Hono {
  const r = new Hono();
  const svc = institutionService;

  // ── Public browse (za registraciju / profil) + admin CRUD ───────────────────

  mountContractRouter(r, institutionContractManifest, {
    institutionListUniversities: async (c) => {
      const result = await svc.getAllUniversities();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listUniversitiesContract, 200, result.value);
    },

    institutionListFacultiesByUniversity: async (c, { params }) => {
      const result = await svc.getFacultiesByUniversity(params.univId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listFacultiesByUniversityContract, 200, result.value);
    },

    institutionListDepartmentsByFaculty: async (c, { params }) => {
      const result = await svc.getDepartmentsByFaculty(params.facId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listDepartmentsByFacultyContract, 200, result.value);
    },

    institutionListChairsByDepartment: async (c, { params }) => {
      const result = await svc.getChairsByDepartment(params.deptId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listChairsByDepartmentContract, 200, result.value);
    },

    institutionListStudyProgramsByFaculty: async (c, { params }) => {
      // Missing repo is a DI/config error, not "no study programs" — fail loudly.
      if (!studyProgramRepo) return sendError(c, structuredError(MessageCode.SERVICE_NOT_CONFIGURED), 500);
      const result = await studyProgramRepo.findActiveByFaculty(params.facId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listStudyProgramsByFacultyContract, 200, result.value);
    },
  });

  // ── Admin CRUD (super_admin only) ───────────────────────────────────────────

  r.route("/admin", createAdminInstitutionRouter(svc, auditService));

  return r;
}
