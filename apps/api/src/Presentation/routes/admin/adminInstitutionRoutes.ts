import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { createAdminChairManagementRouter } from "./adminChairManagementRoutes";
import { createAdminDepartmentManagementRouter } from "./adminDepartmentManagementRoutes";
import { createAdminFacultyManagementRouter } from "./adminFacultyManagementRoutes";
import { createAdminUniversityManagementRouter } from "./adminUniversityManagementRoutes";

export function createAdminInstitutionRouter(svc: IInstitutionService, auditService?: IAuditService): Hono {
  const r = new Hono();

  r.use("/*", authenticate, authorize("super_admin"));

  r.route("/", createAdminUniversityManagementRouter(svc, auditService));
  r.route("/", createAdminFacultyManagementRouter(svc, auditService));
  r.route("/", createAdminDepartmentManagementRouter(svc, auditService));
  r.route("/", createAdminChairManagementRouter(svc, auditService));

  return r;
}
