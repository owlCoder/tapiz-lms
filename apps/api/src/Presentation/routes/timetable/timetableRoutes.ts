import { Hono } from "hono";
import type { ITimetableService } from "../../../Domain/services/timetable/ITimetableService";
import type { TimetablePdfClient } from "../../../Application/services/timetable/TimetablePdfClient";
import { computeEtag, isNotModified, setValidatorHeaders } from "../../contracts/conditionalGet";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  approveChangeRequestContract,
  checkEntryConflictsContract,
  createEntryContract,
  createRoomAvailabilityContract,
  createStudentGroupContract,
  createTeacherAvailabilityContract,
  deleteEntryContract,
  deleteRoomAvailabilityContract,
  deleteStudentGroupContract,
  deleteTeacherAvailabilityContract,
  deleteVersionContract,
  generateFacultyScheduleContract,
  generateVersionContract,
  getVersionHistoryContract,
  getVersionPdfContract,
  getRoomOccupancyPdfContract,
  listEntriesContract,
  listPendingChangeRequestsContract,
  listRoomAvailabilityContract,
  listStudentGroupsContract,
  listTeacherAvailabilityContract,
  listVersionsContract,
  lockEntryContract,
  myChangeRequestsContract,
  myTimetableContract,
  myTimetableForYearContract,
  publishVersionContract,
  rejectChangeRequestContract,
  submitChangeRequestContract,
  timetableContractManifest,
  unlockEntryContract,
  updateEntryContract,
  updateStudentGroupContract,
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
      return respond(c, generateVersionContract, 200, result.value);
    },

    timetableGenerateFacultySchedule: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.generateFacultySchedule(user.facultyId, user.sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, generateFacultyScheduleContract, 200, result.value);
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

    timetableGetRoomOccupancyPdf: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const reportResult = await service.buildRoomOccupancy(user.facultyId, params.versionId);
      if (!reportResult.ok) return sendError(c, reportResult.error, reportResult.statusCode);

      try {
        const pdfBytes = await pdfClient.renderRoomOccupancy(reportResult.value.rooms, {
          studyProgramLabel: reportResult.value.studyProgramLabel,
          semester: reportResult.value.version.semester,
          academicYear: reportResult.value.version.academicYear,
          weeklyCapacityHours: reportResult.value.weeklyCapacityHours,
        });
        c.header("Content-Disposition", `attachment; filename="zauzece-ucionica-${params.versionId}.pdf"`);
        c.header("Cache-Control", "private, no-store");
        return respond(c, getRoomOccupancyPdfContract, 200, pdfBytes as unknown as BodyInit);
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

    timetableLockEntry: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.setEntryLock(user.facultyId, user.sub, params.entryId, true);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, lockEntryContract, 200, result.value);
    },

    timetableUnlockEntry: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.setEntryLock(user.facultyId, user.sub, params.entryId, false);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, unlockEntryContract, 200, result.value);
    },

    timetableCheckEntryConflicts: async (c, { params, query }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const instructorIds = query.instructorIds ? query.instructorIds.split(",").map(Number) : undefined;
      const result = await service.checkEntryConflicts(user.facultyId, params.entryId, { ...query, instructorIds });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, checkEntryConflictsContract, 200, result.value);
    },

    // ── Student groups ────────────────────────────────────────────────────
    timetableListStudentGroups: async (c) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listStudentGroups(user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listStudentGroupsContract, 200, result.value);
    },

    timetableCreateStudentGroup: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.createStudentGroup(user.facultyId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createStudentGroupContract, 201, result.value);
    },

    timetableUpdateStudentGroup: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.updateStudentGroup(user.facultyId, params.groupId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateStudentGroupContract, 200, result.value);
    },

    timetableDeleteStudentGroup: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.deleteStudentGroup(user.facultyId, params.groupId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.TIMETABLE_GROUP_NOT_FOUND), 404);
      return respond(c, deleteStudentGroupContract, 200, { message: "Grupa studenata obrisana" });
    },

    // ── Teacher availability ──────────────────────────────────────────────
    timetableListTeacherAvailability: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listTeacherAvailability(user.facultyId, params.assistantId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listTeacherAvailabilityContract, 200, result.value);
    },

    timetableCreateTeacherAvailability: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.createTeacherAvailability(user.facultyId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createTeacherAvailabilityContract, 201, result.value);
    },

    timetableDeleteTeacherAvailability: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.deleteTeacherAvailability(user.facultyId, params.assistantId, params.availabilityId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.TIMETABLE_ENTRY_NOT_FOUND), 404);
      return respond(c, deleteTeacherAvailabilityContract, 200, { message: "Dostupnost nastavnika obrisana" });
    },

    // ── Room availability ─────────────────────────────────────────────────
    timetableListRoomAvailability: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listRoomAvailability(user.facultyId, params.roomId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listRoomAvailabilityContract, 200, result.value);
    },

    timetableCreateRoomAvailability: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.createRoomAvailability(user.facultyId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createRoomAvailabilityContract, 201, result.value);
    },

    timetableDeleteRoomAvailability: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.deleteRoomAvailability(user.facultyId, params.roomId, params.availabilityId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.TIMETABLE_ENTRY_NOT_FOUND), 404);
      return respond(c, deleteRoomAvailabilityContract, 200, { message: "Dostupnost sale obrisana" });
    },

    // ── Personal (assistant) view ────────────────────────────────────────
    timetableMyTimetable: async (c, { query }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.myTimetable(user.facultyId, user.sub, query.studyProgramId, query.semester, query.academicYear);
      if (!result.ok) return sendError(c, result.error, result.statusCode);

      // Conditional GET: the timetable is still read fresh on every request, so a published change
      // is never missed — only an unchanged body is skipped on the wire.
      const etag = computeEtag(result.value);
      setValidatorHeaders(c, etag);
      if (isNotModified(c, etag)) return respond(c, myTimetableContract, 304, undefined);
      return respond(c, myTimetableContract, 200, result.value);
    },

    timetableMyTimetableForYear: async (c, { query }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.myTimetableForYear(user.facultyId, user.sub, query.academicYear);
      if (!result.ok) return sendError(c, result.error, result.statusCode);

      const etag = computeEtag(result.value);
      setValidatorHeaders(c, etag);
      if (isNotModified(c, etag)) return respond(c, myTimetableForYearContract, 304, undefined);
      return respond(c, myTimetableForYearContract, 200, result.value);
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
