import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { IStudentBaseService } from "../../../Domain/services/student/IStudentBaseService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import type { TranscriptService } from "../../../Application/services/student/TranscriptService";
import {
  studentContractManifest,
  studentDeleteContract,
  studentFilterOptionsContract,
  studentListContract,
  studentMeContract,
  studentPendingContract,
  studentTranscriptPdfContract,
  studentUpdateContract,
} from "../../contracts/student/studentContracts";

export function createStudentRouter(studentService: IStudentBaseService, transcriptService?: TranscriptService): Hono {
  const r = new Hono();
  const svc = studentService;

  mountContractRouter(r, studentContractManifest, {
    studentFilterOptions: async (c) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await svc.getFilterOptions(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentFilterOptionsContract, 200, result.value);
    },

    studentList: async (c, { query }) => {
      // Without a faculty the repository would drop its faculty filter and list every student.
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const queryData = query;
      const pageQuery = { page: queryData.page, limit: queryData.limit };
      const search = queryData.search || undefined;
      const smer = queryData.smer?.toUpperCase() || undefined;
      const enrollmentYear = queryData.enrollmentYear;
      const sortField = queryData.sortField;
      const sortDir = queryData.sortDir;
      const result = await svc.getAllStudentsPaged(pageQuery, search, smer, enrollmentYear, sortField, sortDir, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentListContract, 200, result.value);
    },

    studentPending: async (c) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await svc.getPendingStudents(facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentPendingContract, 200, result.value);
    },

    studentMe: async (c) => {
      const result = await svc.getProfile(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentMeContract, 200, result.value);
    },

    studentTranscriptPdf: async (c) => {
      if (!transcriptService) return sendError(c, structuredError(MessageCode.TRANSCRIPT_PDF_UNAVAILABLE), 503);
      const result = await transcriptService.renderPdf(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentTranscriptPdfContract, 200, {
        body: result.value as unknown as BodyInit,
        contentDisposition: `attachment; filename="uverenje-${new Date().toISOString().slice(0, 10)}.pdf"`,
        cacheControl: "private, no-store",
      });
    },

    studentUpdate: async (c, { params, body }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await svc.updateStudent(params.id, body, facultyId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentUpdateContract, 200, result.value);
    },

    studentDelete: async (c, { params }) => {
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await svc.deleteStudent(params.id, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentDeleteContract, 200, { ok: true });
    },
  });

  return r;
}
