import { Hono } from "hono";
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
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { facultyManagerCoreContractManifest, fmGetAnalyticsKpiContract, fmGetAssistantWorkloadContract, fmGetDepartmentAnalyticsContract, fmGetHealthScoreContract, fmGetProfileContract } from "../../contracts/facultyManager/facultyManagerContracts";
import type { IStudentApprovalService } from "../../../Domain/services/student/IStudentApprovalService";

export function createFacultyManagerRouter(
  fmService: IFacultyManagerService,
  auditService?: IAuditService,
  facultyAnalyticsService?: IFacultyAnalyticsService,
  studentApprovalService?: IStudentApprovalService,
): Hono {
  const r = new Hono();

  // ── Profile + analytics ──────────────────────────────────────────────────────
  // Auth is no longer applied via a parent-level `r.use("*", authenticate/authorize(...))` —
  // every contract below declares `security: { type: "bearer", roles: ["faculty_manager"] }`,
  // and `mountContractRouter` (via `middlewareFor`) applies `authenticate`+`authorize` per route,
  // exactly once. Keeping the old parent-level `r.use` AND the per-contract security would apply
  // the auth chain twice per request (harmless for a valid bearer token, but it broke direct
  // sub-router unit tests that inject `c.set("user", ...)` without a real `Authorization` header,
  // since `authenticate` now runs unconditionally before the handler).
  //
  // `/analytics/kpi` is part of this domain's own manifest (not a separate "analytics" contract
  // domain) — it lives in `facultyManagerRoutes.ts` exactly as it did before the contract
  // migration, gated on `facultyAnalyticsService` being provided (same as the original handwritten
  // `if (facultyAnalyticsService)` guard).

  mountContractRouter(r, facultyManagerCoreContractManifest, {
    fmGetProfile: async (c) => {
      const result = await fmService.getProfile(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.USER_NOT_FOUND), 404);
      const { passwordHash: _, totpSecret: __, totpRecoveryCodes: ___, ...safe } = result.value;
      return respond(c, fmGetProfileContract, 200, safe);
    },

    fmGetAnalyticsKpi: async (c) => {
      if (!facultyAnalyticsService) {
        // Preserves the original behavior: when no analytics service is wired, the route was
        // never registered at all, so Hono fell through to its default 404 for this path.
        return c.notFound();
      }
      const user = c.get("user");
      const facultyId = user.facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await facultyAnalyticsService.getKpi(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetAnalyticsKpiContract, 200, result.value);
    },

    fmGetHealthScore: async (c) => {
      if (!facultyAnalyticsService) {
        return c.notFound();
      }
      const user = c.get("user");
      const facultyId = user.facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await facultyAnalyticsService.getHealthScore(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetHealthScoreContract, 200, result.value);
    },

    fmGetAssistantWorkload: async (c) => {
      if (!facultyAnalyticsService) {
        return c.notFound();
      }
      const user = c.get("user");
      const facultyId = user.facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await facultyAnalyticsService.getAssistantWorkload(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetAssistantWorkloadContract, 200, result.value);
    },

    fmGetDepartmentAnalytics: async (c) => {
      if (!facultyAnalyticsService) {
        return c.notFound();
      }
      const user = c.get("user");
      const facultyId = user.facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await facultyAnalyticsService.getDepartmentComparison(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetDepartmentAnalyticsContract, 200, result.value);
    },
  });

  r.route("/", createFmDepartmentRouter(fmService, auditService));
  r.route("/", createFmAssistantRouter(fmService, auditService));
  r.route("/", createFmStudentRouter(fmService, auditService, studentApprovalService));
  r.route("/", createFmStudyProgramRouter(fmService));

  return r;
}
