import { Hono } from "hono";
import { sendError, sendSuccess } from "../../middleware/errorHandler";
import { SuccessCode } from "../../../shared/successCode";
import { ISubjectService } from "../../../Domain/services/subject/ISubjectService";
import { ISubjectTemplateService } from "../../../Domain/services/subject/ISubjectTemplateService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  subjectContractManifest,
  subjectGetAllContract,
  subjectGetAvailableStudentsContract,
  subjectGetMyContract,
  subjectGetMyInactiveContract,
  subjectGetEnrolledContract,
  subjectGetBrowsableContract,
  subjectSelfEnrollContract,
  subjectSelfUnenrollContract,
  subjectEnrollByCodeContract,
  subjectRegenerateEnrollCodeContract,
  subjectCreateContract,
  subjectCreateFromTemplateContract,
  subjectTemplatePreviewContract,
  subjectReorderContract,
  subjectActivateContract,
  subjectUpdateContract,
  subjectDeactivateContract,
  subjectGetStudentsContract,
  subjectGetStudentsPagedContract,
  subjectEnrollStudentContract,
  subjectUnenrollStudentContract,
  subjectGetAssistantsContract,
  subjectAddAssistantContract,
  subjectRemoveAssistantContract,
  subjectGetStorageUsageContract,
} from "../../contracts/subject/subjectContracts";
import type { Subject } from "../../../Domain/models/Subject";

function stripEnrollCode<T extends Subject>(subjects: T[]): T[] {
  return subjects.map(({ enrollCode: _enrollCode, ...rest }) => rest as T);
}

/**
 * Removes enrollment codes the caller does not own.
 *
 * A code is a bearer credential for joining a subject, so it belongs to the assistant who teaches
 * that subject rather than to anyone holding an account of the right type. This listing is global
 * and unfiltered, so a role check alone is not enough: an assistant would receive every other
 * faculty's codes and could hand one to a student of that faculty, who would then pass the
 * faculty match in `enrollByCode`.
 *
 * `super_admin` administers the whole installation and legitimately sees all of them.
 */
function stripUnownedEnrollCodes<T extends Subject>(
  subjects: T[],
  user: { sub: number; role: string },
): T[] {
  if (user.role === "super_admin") return subjects;
  return subjects.map((subject) => {
    if (user.role === "assistant" && subject.assistant_id === user.sub) return subject;
    const { enrollCode: _enrollCode, ...rest } = subject;
    return rest as T;
  });
}

export function createSubjectRouter(subjectService: ISubjectService, subjectTemplateService: ISubjectTemplateService): Hono {
  const r = new Hono();
  const svc = subjectService;

  mountContractRouter(r, subjectContractManifest, {
    subjectGetAll: async (c) => {
      const result = await svc.getAll();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      // Open to every authenticated role and unfiltered by institution, so each subject keeps its
      // code only for the assistant who teaches it.
      const subjects = stripUnownedEnrollCodes(result.value, c.get("user"));
      return respond(c, subjectGetAllContract, 200, subjects);
    },

    subjectGetAvailableStudents: async (c, { params, query }) => {
      const result = await svc.getAvailableStudents(
        c.get("user").sub,
        params.subjectId,
        { page: query.page, limit: query.limit },
        { smer: query.smer, enrollmentYear: query.enrollmentYear, search: query.search },
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectGetAvailableStudentsContract, 200, result.value);
    },

    subjectGetMy: async (c) => {
      const result = await svc.getMySubjects(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectGetMyContract, 200, result.value);
    },

    subjectGetMyInactive: async (c) => {
      const result = await svc.getInactiveSubjects(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectGetMyInactiveContract, 200, result.value);
    },

    subjectGetEnrolled: async (c) => {
      const result = await svc.getStudentSubjects(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectGetEnrolledContract, 200, stripEnrollCode(result.value));
    },

    subjectGetBrowsable: async (c) => {
      const result = await svc.getBrowsableSubjects(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectGetBrowsableContract, 200, stripEnrollCode(result.value));
    },

    subjectSelfEnroll: async (c, { params }) => {
      const result = await svc.selfEnrollStudent(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectSelfEnrollContract, 200, { message: "Uspešno ste se upisali na predmet" });
    },

    subjectSelfUnenroll: async (c, { params }) => {
      const result = await svc.selfUnenrollStudent(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectSelfUnenrollContract, 200, { message: "Uspešno ste se odjavili sa predmeta" });
    },

    subjectEnrollByCode: async (c, { body }) => {
      const result = await svc.enrollByCode(c.get("user").sub, body.code);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectEnrollByCodeContract, 200, { message: `Uspešno ste se upisali na predmet ${result.value.name}` });
    },

    subjectRegenerateEnrollCode: async (c, { params }) => {
      const result = await svc.regenerateEnrollCode(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectRegenerateEnrollCodeContract, 200, { enrollCode: result.value });
    },

    subjectCreate: async (c, { body }) => {
      const user = c.get("user");
      const result = await svc.create(user.sub, body, user.plan);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectCreateContract, 201, result.value);
    },

    subjectCreateFromTemplate: async (c, { body }) => {
      const user = c.get("user");
      const result = await subjectTemplateService.createFromTemplate(user.sub, body, user.plan);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectCreateFromTemplateContract, 201, result.value);
    },

    subjectTemplatePreview: async (c, { params, query }) => {
      const result = await subjectTemplateService.preview(c.get("user").sub, params.templateSubjectId, query.academicYear);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectTemplatePreviewContract, 200, result.value);
    },

    subjectReorder: async (c, { body }) => {
      const result = await svc.reorder(c.get("user").sub, body.orderedIds);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectReorderContract, 200, { message: "Redosled predmeta sačuvan" });
    },

    subjectActivate: async (c, { params }) => {
      const user = c.get("user");
      const result = await svc.activate(user.sub, params.id, user.plan);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectActivateContract, 200, { message: "Predmet aktiviran" });
    },

    subjectUpdate: async (c, { params, body }) => {
      const result = await svc.update(c.get("user").sub, params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectUpdateContract, 200, result.value);
    },

    subjectDeactivate: async (c, { params }) => {
      const result = await svc.deactivate(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectDeactivateContract, 200, { message: "Predmet deaktiviran" });
    },

    subjectGetStudents: async (c, { params }) => {
      const result = await svc.getSubjectStudents(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectGetStudentsContract, 200, result.value);
    },

    subjectGetStudentsPaged: async (c, { params, query }) => {
      const result = await svc.getSubjectStudentsPaged(c.get("user").sub, params.id, { page: query.page, limit: query.limit }, {
        smer: query.smer,
        enrollmentYear: query.enrollmentYear,
        search: query.search,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectGetStudentsPagedContract, 200, result.value);
    },

    subjectEnrollStudent: async (c, { params, body }) => {
      const result = await svc.enrollStudent(c.get("user").sub, params.id, parseInt(String(body.studentId)));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectEnrollStudentContract, 200, { message: "Student upisan na predmet" });
    },

    subjectEnrollStudentsBulk: async (c, { params, body }) => {
      const ids = body.studentIds.map((id) => parseInt(String(id)));
      const result = await svc.enrollStudentsBulk(c.get("user").sub, params.id, ids);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      const { enrolled, duplicates } = result.value;
      return sendSuccess(c, SuccessCode.STUDENTS_BULK_ENROLLED, {
        params: { enrolled: enrolled.length, duplicates: duplicates.length },
        extra: { enrolled: enrolled.length, duplicates: duplicates.length },
      });
    },

    subjectUnenrollStudent: async (c, { params }) => {
      const result = await svc.unenrollStudent(c.get("user").sub, params.id, params.studentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectUnenrollStudentContract, 200, { message: "Student otpisan sa predmeta" });
    },

    subjectGetAssistants: async (c, { params }) => {
      const result = await svc.getSubjectAssistants(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectGetAssistantsContract, 200, result.value);
    },

    subjectAddAssistant: async (c, { params, body }) => {
      const result = await svc.addAssistant(c.get("user").sub, params.id, parseInt(String(body.assistantId)));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectAddAssistantContract, 201, { message: "Asistent dodat na predmet" });
    },

    subjectRemoveAssistant: async (c, { params }) => {
      const result = await svc.removeAssistant(c.get("user").sub, params.id, params.assistantId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectRemoveAssistantContract, 200, { message: "Asistent uklonjen sa predmeta" });
    },

    subjectGetStorageUsage: async (c, { params }) => {
      const user = c.get("user");
      const result = await svc.getStorageUsage(user.sub, user.role, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, subjectGetStorageUsageContract, 200, result.value);
    },
  });

  return r;
}
