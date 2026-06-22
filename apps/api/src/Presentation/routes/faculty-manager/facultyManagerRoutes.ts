import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { IFacultyAnalyticsService } from "../../../Domain/services/analytics/IFacultyAnalyticsService";
import { createFmDepartmentRouter } from "./fmDepartmentRoutes";
import { createFmAssistantRouter } from "./fmAssistantRoutes";
import { createFmStudentRouter } from "./fmStudentRoutes";
import { createFmStudyProgramRouter } from "./fmStudyProgramRoutes";

export function createFacultyManagerRouter(
  fmService: IFacultyManagerService,
  auditService?: IAuditService,
  facultyAnalyticsService?: IFacultyAnalyticsService,
): Hono {
  const r = new Hono();

  r.use("*", authenticate);
  r.use("*", authorize("faculty_manager"));

  // ── Profile ─────────────────────────────────────────────────────────────────

  r.get("/me", async (c) => {
    const result = await fmService.getProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, structuredError(MessageCode.USER_NOT_FOUND), 404);
    const { passwordHash: _, totpSecret: __, totpRecoveryCodes: ___, ...safe } = result.value;
    return c.json(safe);
  });

  r.route("/", createFmDepartmentRouter(fmService, auditService));
  r.route("/", createFmAssistantRouter(fmService, auditService));
  r.route("/", createFmStudentRouter(fmService, auditService));
  r.route("/", createFmStudyProgramRouter(fmService));

  if (facultyAnalyticsService) {
    r.get("/analytics/kpi", async (c) => {
      const user = c.get("user");
      const facultyId = user.facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await facultyAnalyticsService.getKpi(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value);
    });
  }

  return r;
}
