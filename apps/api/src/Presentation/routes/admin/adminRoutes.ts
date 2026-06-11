import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import type { IAdminService } from "../../../Domain/services/admin/IAdminService";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { createAdminAssistantRouter } from "./adminAssistantRoutes";
import { createAdminFacultyLogoRouter } from "./adminFacultyLogoRoutes";
import { createAdminManagerRouter } from "./adminManagerRoutes";
import { createAdminStudentRouter } from "./adminStudentRoutes";
import { createAdminUniversityRouter } from "./adminUniversityRoutes";

export function createAdminRouter(adminService: IAdminService, institutionService: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.use("*", authenticate);
  r.use("*", authorize("super_admin"));

  r.route("/", createAdminManagerRouter(adminService, auditService));
  r.route("/", createAdminAssistantRouter(adminService, auditService));
  r.route("/", createAdminStudentRouter(adminService, auditService));
  r.route("/", createAdminFacultyLogoRouter(institutionService));
  r.route("/", createAdminUniversityRouter(institutionService, auditService));

  return r;
}
