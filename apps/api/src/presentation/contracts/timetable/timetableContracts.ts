import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  assistantIdParamSchema,
  changeRequestIdParamSchema,
  conflictCheckQuerySchema,
  createEntryBodySchema,
  createRoomAvailabilityBodySchema,
  createStudentGroupBodySchema,
  createTeacherAvailabilityBodySchema,
  decideChangeRequestBodySchema,
  entryIdParamSchema,
  generateFacultyScheduleBodySchema,
  generateVersionBodySchema,
  groupIdParamSchema,
  myTimetableForYearQuerySchema,
  myTimetableQuerySchema,
  roomAvailabilityIdParamSchema,
  roomIdParamSchema,
  submitChangeRequestBodySchema,
  teacherAvailabilityIdParamSchema,
  updateEntryBodySchema,
  updateStudentGroupBodySchema,
  versionIdParamSchema,
} from "../../schemas/timetable/timetableSchemas";
import {
  conflictCheckResultSchema,
  generateFacultyScheduleResultSchema,
  generateVersionResultSchema,
  messageResultSchema,
  roomAvailabilityListSchema,
  roomAvailabilitySchema,
  studentGroupListSchema,
  studentGroupSchema,
  teacherAvailabilityListSchema,
  teacherAvailabilitySchema,
  timetableChangeRequestListSchema,
  timetableChangeRequestSchema,
  timetableEntryListSchema,
  timetableEntrySchema,
  timetableEntryWithNamesListSchema,
  timetableVersionHistoryListSchema,
  timetableVersionListSchema,
  timetableVersionSchema,
} from "./timetableResponses";

/** Faculty manager owns the timetable for its own faculty. */
const manageSecurity = { type: "bearer" as const, roles: ["faculty_manager" as const] };
/** Assistants and faculty managers can both view entries (assistant: own instructor view; FM: full CRUD elsewhere). */
const viewSecurity = { type: "bearer" as const, roles: ["assistant" as const, "faculty_manager" as const] };
/** Assistant-only: submitting/viewing their own change requests. */
const assistantSecurity = { type: "bearer" as const, roles: ["assistant" as const] };

// ── Versions (faculty manager) ──────────────────────────────────────────────

export const listVersionsContract = defineContract({
  operationId: "timetableListVersions",
  tags: ["timetable"],
  method: "get",
  path: "/versions",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: timetableVersionListSchema },
  }, [401, 403, 500]),
});

export const generateVersionContract = defineContract({
  operationId: "timetableGenerateVersion",
  tags: ["timetable"],
  method: "post",
  path: "/versions/generate",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: generateVersionBodySchema, contentType: "application/json" },
  responses: withErrors({
    // 200 (not 201) even on the "generated" branch — the union covers both outcomes and neither
    // is a sub-resource creation failure; "infeasible" is a normal, successful response shape.
    200: { json: generateVersionResultSchema },
  }, [400, 401, 403, 500]),
});

export const generateFacultyScheduleContract = defineContract({
  operationId: "timetableGenerateFacultySchedule",
  tags: ["timetable"],
  method: "post",
  path: "/faculty-schedules/generate",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: generateFacultyScheduleBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: generateFacultyScheduleResultSchema },
  }, [400, 401, 403, 500]),
});

export const publishVersionContract = defineContract({
  operationId: "timetablePublishVersion",
  tags: ["timetable"],
  method: "post",
  path: "/versions/:versionId/publish",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: versionIdParamSchema },
  responses: withErrors({
    200: { json: timetableVersionSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const deleteVersionContract = defineContract({
  operationId: "timetableDeleteVersion",
  tags: ["timetable"],
  method: "delete",
  path: "/versions/:versionId",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: versionIdParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

export const getVersionHistoryContract = defineContract({
  operationId: "timetableGetVersionHistory",
  tags: ["timetable"],
  method: "get",
  path: "/versions/:versionId/history",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: versionIdParamSchema },
  responses: withErrors({
    200: { json: timetableVersionHistoryListSchema },
  }, [401, 403, 404, 500]),
});

/** Streams the version's timetable as a PDF (rendered on-demand via `tapiz-services/pdf`). */
export const getVersionPdfContract = defineContract({
  operationId: "timetableGetVersionPdf",
  tags: ["timetable"],
  method: "get",
  path: "/versions/:versionId/pdf",
  security: viewSecurity,
  requiredFeatures: [],
  // Stays typescript-only, same rationale as billingPdfContract — Android downloads binary PDFs
  // via a hand-written OkHttp call, not the generated Retrofit client.
  clientTargets: ["typescript"],
  request: { params: versionIdParamSchema },
  responses: withErrors({
    200: { binary: true, contentType: "application/pdf" },
  }, [401, 403, 404, 500]),
});

/** Streams the version's weekly per-room occupancy report as a PDF. */
export const getRoomOccupancyPdfContract = defineContract({
  operationId: "timetableGetRoomOccupancyPdf",
  tags: ["timetable"],
  method: "get",
  path: "/versions/:versionId/room-occupancy/pdf",
  security: viewSecurity,
  requiredFeatures: [],
  // Binary download, typescript-only for the same reason as getVersionPdfContract.
  clientTargets: ["typescript"],
  request: { params: versionIdParamSchema },
  responses: withErrors({
    200: { binary: true, contentType: "application/pdf" },
  }, [401, 403, 404, 500]),
});

// ── Entries (faculty manager CRUD within a version) ─────────────────────────

export const listEntriesContract = defineContract({
  operationId: "timetableListEntries",
  tags: ["timetable"],
  method: "get",
  path: "/versions/:versionId/entries",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: versionIdParamSchema },
  responses: withErrors({
    200: { json: timetableEntryListSchema },
  }, [401, 403, 404, 500]),
});

export const createEntryContract = defineContract({
  operationId: "timetableCreateEntry",
  tags: ["timetable"],
  method: "post",
  path: "/versions/:versionId/entries",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createEntryBodySchema, contentType: "application/json", params: versionIdParamSchema },
  responses: withErrors({
    201: { json: timetableEntrySchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const updateEntryContract = defineContract({
  operationId: "timetableUpdateEntry",
  tags: ["timetable"],
  method: "patch",
  path: "/entries/:entryId",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateEntryBodySchema, contentType: "application/json", params: entryIdParamSchema },
  responses: withErrors({
    200: { json: timetableEntrySchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const deleteEntryContract = defineContract({
  operationId: "timetableDeleteEntry",
  tags: ["timetable"],
  method: "delete",
  path: "/entries/:entryId",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entryIdParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [401, 403, 404, 500]),
});

export const lockEntryContract = defineContract({
  operationId: "timetableLockEntry",
  tags: ["timetable"],
  method: "post",
  path: "/entries/:entryId/lock",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entryIdParamSchema },
  responses: withErrors({
    200: { json: timetableEntrySchema },
  }, [401, 403, 404, 500]),
});

export const unlockEntryContract = defineContract({
  operationId: "timetableUnlockEntry",
  tags: ["timetable"],
  method: "delete",
  path: "/entries/:entryId/lock",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entryIdParamSchema },
  responses: withErrors({
    200: { json: timetableEntrySchema },
  }, [401, 403, 404, 500]),
});

/** Pre-save conflict check for the manual-edit UI — same rule as updateEntry's collision check, exposed read-only. */
export const checkEntryConflictsContract = defineContract({
  operationId: "timetableCheckEntryConflicts",
  tags: ["timetable"],
  method: "get",
  path: "/entries/:entryId/conflicts",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: entryIdParamSchema, query: conflictCheckQuerySchema },
  responses: withErrors({
    200: { json: conflictCheckResultSchema },
  }, [400, 401, 403, 404, 500]),
});

// ── Student groups (hierarchy for MILP group-conflict constraints) ─────────

export const listStudentGroupsContract = defineContract({
  operationId: "timetableListStudentGroups",
  tags: ["timetable"],
  method: "get",
  path: "/student-groups",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: studentGroupListSchema },
  }, [401, 403, 500]),
});

export const createStudentGroupContract = defineContract({
  operationId: "timetableCreateStudentGroup",
  tags: ["timetable"],
  method: "post",
  path: "/student-groups",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createStudentGroupBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: studentGroupSchema },
  }, [400, 401, 403, 500]),
});

export const updateStudentGroupContract = defineContract({
  operationId: "timetableUpdateStudentGroup",
  tags: ["timetable"],
  method: "patch",
  path: "/student-groups/:groupId",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateStudentGroupBodySchema, contentType: "application/json", params: groupIdParamSchema },
  responses: withErrors({
    200: { json: studentGroupSchema },
  }, [400, 401, 403, 404, 500]),
});

export const deleteStudentGroupContract = defineContract({
  operationId: "timetableDeleteStudentGroup",
  tags: ["timetable"],
  method: "delete",
  path: "/student-groups/:groupId",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: groupIdParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [401, 403, 404, 500]),
});

// ── Teacher availability (MILP candidate pruning) ───────────────────────────

export const listTeacherAvailabilityContract = defineContract({
  operationId: "timetableListTeacherAvailability",
  tags: ["timetable"],
  method: "get",
  path: "/teacher-availability/:assistantId",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: assistantIdParamSchema },
  responses: withErrors({
    200: { json: teacherAvailabilityListSchema },
  }, [401, 403, 500]),
});

export const createTeacherAvailabilityContract = defineContract({
  operationId: "timetableCreateTeacherAvailability",
  tags: ["timetable"],
  method: "post",
  path: "/teacher-availability",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createTeacherAvailabilityBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: teacherAvailabilitySchema },
  }, [400, 401, 403, 500]),
});

export const deleteTeacherAvailabilityContract = defineContract({
  operationId: "timetableDeleteTeacherAvailability",
  tags: ["timetable"],
  method: "delete",
  path: "/teacher-availability/:assistantId/:availabilityId",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: teacherAvailabilityIdParamSchema.extend({ assistantId: assistantIdParamSchema.shape.assistantId }) },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [401, 403, 404, 500]),
});

// ── Room availability (MILP candidate pruning) ──────────────────────────────

export const listRoomAvailabilityContract = defineContract({
  operationId: "timetableListRoomAvailability",
  tags: ["timetable"],
  method: "get",
  path: "/room-availability/:roomId",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: roomIdParamSchema },
  responses: withErrors({
    200: { json: roomAvailabilityListSchema },
  }, [401, 403, 500]),
});

export const createRoomAvailabilityContract = defineContract({
  operationId: "timetableCreateRoomAvailability",
  tags: ["timetable"],
  method: "post",
  path: "/room-availability",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createRoomAvailabilityBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: roomAvailabilitySchema },
  }, [400, 401, 403, 500]),
});

export const deleteRoomAvailabilityContract = defineContract({
  operationId: "timetableDeleteRoomAvailability",
  tags: ["timetable"],
  method: "delete",
  path: "/room-availability/:roomId/:availabilityId",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: roomAvailabilityIdParamSchema.extend({ roomId: roomIdParamSchema.shape.roomId }) },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [401, 403, 404, 500]),
});

// ── Personal (assistant) view ───────────────────────────────────────────────

export const myTimetableContract = defineContract({
  operationId: "timetableMyTimetable",
  tags: ["timetable"],
  method: "get",
  path: "/my-timetable",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: myTimetableQuerySchema },
  responses: withErrors({
    200: { json: timetableEntryWithNamesListSchema },
    /** Conditional GET: the caller's `If-None-Match` still matches, so the body is not re-sent. */
    304: { empty: true },
  }, [400, 401, 403, 404, 500]),
});

/** Zero-click default for "My Timetable" — entries across every published version in the
 *  faculty for one academic year, no program/semester picking needed. Never 404s on empty
 *  results (unlike `myTimetableContract`'s single-tuple lookup). */
export const myTimetableForYearContract = defineContract({
  operationId: "timetableMyTimetableForYear",
  tags: ["timetable"],
  method: "get",
  path: "/my-timetable/current",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: myTimetableForYearQuerySchema },
  responses: withErrors({
    200: { json: timetableEntryWithNamesListSchema },
    /** Conditional GET: the caller's `If-None-Match` still matches, so the body is not re-sent. */
    304: { empty: true },
  }, [400, 401, 403, 500]),
});

// ── Change requests ──────────────────────────────────────────────────────────

/** Assistant-only: instructor on the entry submits a proposed change against a `published` version. */
export const submitChangeRequestContract = defineContract({
  operationId: "timetableSubmitChangeRequest",
  tags: ["timetable"],
  method: "post",
  path: "/change-requests",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: submitChangeRequestBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: timetableChangeRequestSchema },
  }, [400, 401, 403, 404, 500]),
});

export const myChangeRequestsContract = defineContract({
  operationId: "timetableMyChangeRequests",
  tags: ["timetable"],
  method: "get",
  path: "/my-change-requests",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: timetableChangeRequestListSchema },
  }, [401, 403, 500]),
});

/** FM approval tab: pending change requests across the faculty's timetable entries. */
export const listPendingChangeRequestsContract = defineContract({
  operationId: "timetableListPendingChangeRequests",
  tags: ["timetable"],
  method: "get",
  path: "/pending-change-requests",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: timetableChangeRequestListSchema },
  }, [401, 403, 500]),
});

/** FM-only: applies the proposed change (after re-running collision check), writes history, emails the requester. */
export const approveChangeRequestContract = defineContract({
  operationId: "timetableApproveChangeRequest",
  tags: ["timetable"],
  method: "post",
  path: "/change-requests/:requestId/approve",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: decideChangeRequestBodySchema, contentType: "application/json", params: changeRequestIdParamSchema },
  responses: withErrors({
    200: { json: timetableChangeRequestSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

/** FM-only: rejects with an optional note, emails the requester. */
export const rejectChangeRequestContract = defineContract({
  operationId: "timetableRejectChangeRequest",
  tags: ["timetable"],
  method: "post",
  path: "/change-requests/:requestId/reject",
  security: manageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: decideChangeRequestBodySchema, contentType: "application/json", params: changeRequestIdParamSchema },
  responses: withErrors({
    200: { json: timetableChangeRequestSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const timetableContractManifest = defineContractRouter({
  prefix: "/timetable",
  routes: [
    listVersionsContract,
    generateVersionContract,
    generateFacultyScheduleContract,
    publishVersionContract,
    deleteVersionContract,
    getVersionHistoryContract,
    getVersionPdfContract,
    getRoomOccupancyPdfContract,
    listEntriesContract,
    createEntryContract,
    updateEntryContract,
    deleteEntryContract,
    lockEntryContract,
    unlockEntryContract,
    checkEntryConflictsContract,
    listStudentGroupsContract,
    createStudentGroupContract,
    updateStudentGroupContract,
    deleteStudentGroupContract,
    listTeacherAvailabilityContract,
    createTeacherAvailabilityContract,
    deleteTeacherAvailabilityContract,
    listRoomAvailabilityContract,
    createRoomAvailabilityContract,
    deleteRoomAvailabilityContract,
    myTimetableContract,
    myTimetableForYearContract,
    submitChangeRequestContract,
    myChangeRequestsContract,
    listPendingChangeRequestsContract,
    approveChangeRequestContract,
    rejectChangeRequestContract,
  ],
});
