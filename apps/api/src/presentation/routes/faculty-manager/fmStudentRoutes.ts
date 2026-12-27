import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { IStudentApprovalService } from "../../../Domain/services/student/IStudentApprovalService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  fmActivateStudentContract,
  fmApproveStudentContract,
  fmGetPendingStudentsContract,
  fmGetStudentByIdContract,
  fmGetStudentsContract,
  fmStudentContractManifest,
} from "../../contracts/facultyManager/facultyManagerContracts";

export function createFmStudentRouter(fmService: IFacultyManagerService, auditService?: IAuditService, studentApprovalService?: IStudentApprovalService): Hono {
  const r = new Hono();

  mountContractRouter(r, fmStudentContractManifest, {
    fmGetStudents: async (c) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getStudents(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetStudentsContract, 200, result.value);
    },

    fmGetPendingStudents: async (c) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getPendingStudents(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetPendingStudentsContract, 200, result.value);
    },

    fmGetStudentById: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getStudentById(params.id, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetStudentByIdContract, 200, result.value);
    },

    fmActivateStudent: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.activateStudent(params.id, facultyId, body.isActive);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId,
        action: body.isActive ? "student_activated" : "student_deactivated",
        entityType: "student",
        entityId: params.id,
      });
      return respond(c, fmActivateStudentContract, 200, { message: "Status studenta ažuriran" });
    },

    fmApproveStudent: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      if (!studentApprovalService) return sendError(c, structuredError(MessageCode.INTERNAL_ERROR), 500);
      // Idempotent: approving an already approved student succeeds. The service writes the audit entry.
      const result = await studentApprovalService.approve({ id: c.get("user").sub, role: c.get("user").role as "faculty_manager" | "super_admin", facultyId }, [params.id]);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmApproveStudentContract, 200, { message: "Nalog studenta je odobren" });
    },
  });

  return r;
}
