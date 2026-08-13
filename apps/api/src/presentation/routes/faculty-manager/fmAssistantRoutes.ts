import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IFacultyManagerService } from "../../../Domain/services/facultyManager/IFacultyManagerService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { logRouteAudit } from "../shared/auditRouteHelper";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  fmActivateAssistantContract,
  fmAssistantContractManifest,
  fmCreateAssistantContract,
  fmGetAssistantByIdContract,
  fmGetAssistantSubjectsContract,
  fmGetAssistantsContract,
  fmUpdateAssistantContract,
} from "../../contracts/facultyManager/facultyManagerContracts";

export function createFmAssistantRouter(fmService: IFacultyManagerService, auditService?: IAuditService): Hono {
  const r = new Hono();

  mountContractRouter(r, fmAssistantContractManifest, {
    fmGetAssistants: async (c) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getAssistants(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetAssistantsContract, 200, result.value);
    },

    fmGetAssistantById: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getAssistantById(params.id, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetAssistantByIdContract, 200, result.value);
    },

    fmGetAssistantSubjects: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getAssistantSubjects(params.id, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetAssistantSubjectsContract, 200, result.value);
    },

    fmCreateAssistant: async (c, { body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.createAssistant(facultyId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, { facultyId, action: "assistant_created", entityType: "assistant", entityId: result.value.id });
      return respond(c, fmCreateAssistantContract, 201, result.value);
    },

    fmUpdateAssistant: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.updateAssistant(params.id, facultyId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmUpdateAssistantContract, 200, { message: "Asistent ažuriran" });
    },

    fmActivateAssistant: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.activateAssistant(params.id, facultyId, body.isActive);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, {
        facultyId,
        action: body.isActive ? "assistant_activated" : "assistant_deactivated",
        entityType: "assistant",
        entityId: params.id,
      });
      return respond(c, fmActivateAssistantContract, 200, { message: "Status asistenta ažuriran" });
    },
  });

  return r;
}
