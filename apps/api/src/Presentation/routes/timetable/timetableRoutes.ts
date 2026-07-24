import { Hono } from "hono";
import type { ITimetableService } from "../../../Domain/services/timetable/ITimetableService";
import type { TimetablePdfClient } from "../../../Application/services/timetable/TimetablePdfClient";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  approveChangeRequestContract,
  createEntryContract,
  deleteEntryContract,
  deleteVersionContract,
  generateVersionContract,
  getVersionHistoryContract,
  getVersionPdfContract,
  listEntriesContract,
  listPendingChangeRequestsContract,
  listVersionsContract,
  myChangeRequestsContract,
  myTimetableContract,
  publishVersionContract,
  rejectChangeRequestContract,
  submitChangeRequestContract,
  timetableContractManifest,
  updateEntryContract,
} from "../../contracts/timetable/timetableContracts";

export function createTimetableRouter(service: ITimetableService, pdfClient: TimetablePdfClient): Hono {
  const r = new Hono();

  mountContractRouter(r, timetableContractManifest, {
    // ── Versions ─────────────────────────────────────────────────────────
    timetableListVersions: async (c) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listVersions(user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listVersionsContract, 200, result.value);
    },

    timetableGenerateVersion: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.generateVersion(user.facultyId, user.sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, generateVersionContract, 201, result.value);
    },

    timetablePublishVersion: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.publishVersion(user.facultyId, params.versionId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, publishVersionContract, 200, result.value);
    },

    timetableDeleteVersion: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.deleteVersion(user.facultyId, params.versionId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.TIMETABLE_VERSION_NOT_FOUND), 404);
      return respond(c, deleteVersionContract, 200, { message: "Verzija rasporeda obrisana" });
    },

    timetableGetVersionHistory: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listHistory(user.facultyId, params.versionId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getVersionHistoryContract, 200, result.value);
    },

    timetableGetVersionPdf: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const rowsResult = await service.buildPdfRows(user.facultyId, params.versionId);
      if (!rowsResult.ok) return sendError(c, rowsResult.error, rowsResult.statusCode);

      try {
        const pdfBytes = await pdfClient.renderTimetable(rowsResult.value.rows, {
          studyProgramLabel: rowsResult.value.studyProgramLabel,
          semester: rowsResult.value.version.semester,
          academicYear: rowsResult.value.version.academicYear,
        });
        c.header("Content-Disposition", `attachment; filename="raspored-${params.versionId}.pdf"`);
        c.header("Cache-Control", "private, no-store");
        return respond(c, getVersionPdfContract, 200, pdfBytes as unknown as BodyInit);
      } catch {
        return sendError(c, structuredError(MessageCode.TIMETABLE_PDF_RENDER_FAILED), 500);
      }
    },

    // ── Entries ──────────────────────────────────────────────────────────
    timetableListEntries: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listEntries(user.facultyId, params.versionId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listEntriesContract, 200, result.value);
    },

    timetableCreateEntry: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.createEntry(user.facultyId, user.sub, params.versionId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createEntryContract, 201, result.value);
    },

    timetableUpdateEntry: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.updateEntry(user.facultyId, user.sub, params.entryId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateEntryContract, 200, result.value);
    },

    timetableDeleteEntry: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.deleteEntry(user.facultyId, user.sub, params.entryId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.TIMETABLE_ENTRY_NOT_FOUND), 404);
      return respond(c, deleteEntryContract, 200, { message: "Termin obrisan" });
    },

    // ── Personal (assistant) view ────────────────────────────────────────
    timetableMyTimetable: async (c, { query }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.myTimetable(user.facultyId, user.sub, query.studyProgramId, query.semester, query.academicYear);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, myTimetableContract, 200, result.value);
    },

    // ── Change requests ──────────────────────────────────────────────────
    timetableSubmitChangeRequest: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.submitChangeRequest(user.sub, user.facultyId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, submitChangeRequestContract, 201, result.value);
    },

    timetableMyChangeRequests: async (c) => {
      const result = await service.listMyChangeRequests(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, myChangeRequestsContract, 200, result.value);
    },

    timetableListPendingChangeRequests: async (c) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listPendingChangeRequests(user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listPendingChangeRequestsContract, 200, result.value);
    },

    timetableApproveChangeRequest: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.approveChangeRequest(user.facultyId, user.sub, params.requestId, body.decisionNote);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, approveChangeRequestContract, 200, result.value);
    },

    timetableRejectChangeRequest: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.rejectChangeRequest(user.facultyId, user.sub, params.requestId, body.decisionNote);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, rejectChangeRequestContract, 200, result.value);
    },
  });

  return r;
}
