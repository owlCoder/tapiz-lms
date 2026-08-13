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
  fmAssignAssistantToChairContract,
  fmAssignSubjectDepartmentContract,
  fmCreateChairContract,
  fmCreateDepartmentContract,
  fmDeleteChairContract,
  fmDeleteDepartmentContract,
  fmDepartmentContractManifest,
  fmGetChairsContract,
  fmGetDepartmentSubjectsContract,
  fmGetDepartmentsContract,
  fmUnassignAssistantFromChairContract,
  fmUpdateChairContract,
  fmUpdateDepartmentContract,
} from "../../contracts/facultyManager/facultyManagerContracts";

export function createFmDepartmentRouter(fmService: IFacultyManagerService, auditService?: IAuditService): Hono {
  const r = new Hono();

  mountContractRouter(r, fmDepartmentContractManifest, {
    fmGetDepartments: async (c) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getDepartments(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetDepartmentsContract, 200, result.value);
    },

    fmCreateDepartment: async (c, { body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.createDepartment(facultyId, body.name, body.shortName);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await logRouteAudit(c, auditService, { facultyId, action: "department_created", entityType: "department", entityId: result.value.id });
      return respond(c, fmCreateDepartmentContract, 201, result.value);
    },

    fmUpdateDepartment: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.updateDepartment(params.id, facultyId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmUpdateDepartmentContract, 200, result.value);
    },

    fmDeleteDepartment: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.deleteDepartment(params.id, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmDeleteDepartmentContract, 200, { message: "Departman obrisan" });
    },

    fmGetChairs: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getChairs(params.deptId, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetChairsContract, 200, result.value);
    },

    fmCreateChair: async (c, { body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.createChair(body.departmentId, facultyId, body.name, body.shortName);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmCreateChairContract, 201, result.value);
    },

    fmUpdateChair: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.updateChair(params.id, facultyId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmUpdateChairContract, 200, result.value);
    },

    fmDeleteChair: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.deleteChair(params.id, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmDeleteChairContract, 200, { message: "Katedra obrisana" });
    },

    fmAssignAssistantToChair: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.assignAssistantToChair(body.assistantId, facultyId, params.id, body.departmentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmAssignAssistantToChairContract, 200, { message: "Asistent dodeljen katedri" });
    },

    fmUnassignAssistantFromChair: async (c, { body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.assignAssistantToChair(body.assistantId, facultyId, null, null);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmUnassignAssistantFromChairContract, 200, { message: "Asistent uklonjen sa katedre" });
    },

    fmGetDepartmentSubjects: async (c, { query }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.getDepartmentSubjects(facultyId, query.studyProgramId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmGetDepartmentSubjectsContract, 200, result.value);
    },

    fmAssignSubjectDepartment: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await fmService.assignSubjectDepartment(params.id, facultyId, body.departmentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, fmAssignSubjectDepartmentContract, 200, { message: "Predmet dodeljen departmanu" });
    },
  });

  return r;
}
