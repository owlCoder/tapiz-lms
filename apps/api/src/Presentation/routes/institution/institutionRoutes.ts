import { Hono } from "hono";
import { authenticate } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseParams } from "../../middleware/validate";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import {
  departmentIdParamSchema,
  facultyIdParamSchema,
  universityIdParamSchema,
} from "../../schemas/institutionSchemas";
import { createAdminInstitutionRouter } from "../admin/adminInstitutionRoutes";

export function createInstitutionRouter(institutionService: IInstitutionService, studyProgramRepo?: IStudyProgramRepository, auditService?: IAuditService): Hono {
  const r = new Hono();
  const svc = institutionService;

  // ── Public browse (za registraciju / profil) ────────────────────────────────

  r.get("/universities", async (c) => {
    const result = await svc.getAllUniversities();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/universities/:univId/faculties", async (c) => {
    const { univId } = parseParams(c, universityIdParamSchema);
    const result = await svc.getFacultiesByUniversity(univId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/faculties/:facId/departments", authenticate, async (c) => {
    const { facId } = parseParams(c, facultyIdParamSchema);
    const result = await svc.getDepartmentsByFaculty(facId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/departments/:deptId/chairs", authenticate, async (c) => {
    const { deptId } = parseParams(c, departmentIdParamSchema);
    const result = await svc.getChairsByDepartment(deptId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── Public: active study programs for a faculty (for registration) ──────────

  r.get("/faculties/:facId/study-programs", async (c) => {
    const { facId } = parseParams(c, facultyIdParamSchema);
    // Missing repo is a DI/config error, not "no study programs" — fail loudly.
    if (!studyProgramRepo) return sendError(c, structuredError(MessageCode.SERVICE_NOT_CONFIGURED), 500);
    const result = await studyProgramRepo.findActiveByFaculty(facId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── Admin CRUD (super_admin only) ───────────────────────────────────────────

  r.route("/admin", createAdminInstitutionRouter(svc, auditService));

  return r;
}
