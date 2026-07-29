import { defineContract, defineContractRouter } from "../defineContract";
import { attendanceWeeklyTrendContract } from "./attendanceWeeklyTrendContract";
export { attendanceWeeklyTrendContract } from "./attendanceWeeklyTrendContract";
import { attendanceHeatmapContract } from "./attendanceHeatmapContract";
export { attendanceHeatmapContract } from "./attendanceHeatmapContract";
import { myAllAttendanceContract } from "./attendanceMyAllContract";
export { myAllAttendanceContract } from "./attendanceMyAllContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  allAttendanceQuerySchema,
  attendanceIdParamSchema,
  attendanceStudentStatsQuerySchema,
  manualAttendanceBodySchema,
  manualBulkAttendanceBodySchema,
  scanAttendanceBodySchema,
  scanStudentBodySchema,
  sessionIdParamSchema,
  subjectIdQuerySchema,
} from "../../schemas/attendanceSchemas";
import {
  attendanceMatrixSchema,
  attendancePageResultSchema,
  attendanceStatsSchema,
  attendanceWithStudentListSchema,
  deleteAttendanceMessageSchema,
  manualAttendanceResultSchema,
  manualBulkAttendanceResultSchema,
  myAttendanceResponseSchema,
  scanResultSchema,
  scanStudentResultSchema,
  studentQrTokenResultSchema,
  studentStatsPageResultSchema,
} from "./attendanceResponses";

// ── Student routes ────────────────────────────────────────────────────────────

export const scanAttendanceContract = defineContract({
  operationId: "attendanceScan",
  tags: ["attendance"],
  method: "post",
  path: "/scan",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: scanAttendanceBodySchema, contentType: "application/json" },
  responses: {
    200: { json: scanResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const myAttendanceContract = defineContract({
  operationId: "attendanceMy",
  tags: ["attendance"],
  method: "get",
  path: "/my",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: subjectIdQuerySchema },
  responses: {
    200: { json: myAttendanceResponseSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * "Moj QR" — a short-lived signed identity token the student renders as a personal QR code,
 * for the assistant-scans-student flow (`attendanceScanStudent`). Pure JWT signing, no DB.
 */
export const myQrTokenContract = defineContract({
  operationId: "attendanceMyQrToken",
  tags: ["attendance"],
  method: "get",
  path: "/my-qr-token",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: studentQrTokenResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Assistant routes ──────────────────────────────────────────────────────────

/**
 * Assistant scans a student's personal "Moj QR" code (see `attendanceMyQrToken`) to record that
 * student's attendance for a session — the complement of the student self-scan flow. 409 =
 * already recorded (either flow), 400 = invalid/expired student QR, 404 = session not found.
 */
export const scanStudentContract = defineContract({
  operationId: "attendanceScanStudent",
  tags: ["attendance"],
  method: "post",
  path: "/scan-student",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: scanStudentBodySchema, contentType: "application/json" },
  responses: {
    200: { json: scanStudentResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const attendanceBySessionContract = defineContract({
  operationId: "attendanceBySession",
  tags: ["attendance"],
  method: "get",
  path: "/by-session/:sessionId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: sessionIdParamSchema },
  responses: {
    200: { json: attendanceWithStudentListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const allAttendanceContract = defineContract({
  operationId: "attendanceAll",
  tags: ["attendance"],
  method: "get",
  path: "/all",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  // Android-excluded: `AssistantApi.allAttendance` is declared in the hand-written interface but
  // never actually called by any repository/viewmodel (grepped `apps/android` for call sites —
  // none found). No real Android consumer today; keep TS-only until one exists, to avoid
  // committing to an Android client surface nobody uses.
  clientTargets: ["typescript"],
  request: { query: allAttendanceQuerySchema },
  responses: {
    200: { json: attendancePageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const attendanceStatsContract = defineContract({
  operationId: "attendanceStats",
  tags: ["attendance"],
  method: "get",
  path: "/stats",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["analytics"],
  clientTargets: ["typescript", "android"],
  request: { query: subjectIdQuerySchema },
  responses: {
    200: { json: attendanceStatsSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const studentStatsContract = defineContract({
  operationId: "attendanceStudentStats",
  tags: ["attendance"],
  method: "get",
  path: "/student-stats",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["analytics"],
  // Android-excluded: no Android consumer found (grepped `apps/android` for "student-stats" —
  // only a stale doc mention in `docs/archive/04-tapiz-lms-android-merged.md`, no Kotlin call
  // site). Keep TS-only until a real consumer lands.
  clientTargets: ["typescript"],
  request: { query: attendanceStudentStatsQuerySchema },
  responses: {
    200: { json: studentStatsPageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const attendanceMatrixContract = defineContract({
  operationId: "attendanceMatrix",
  tags: ["attendance"],
  method: "get",
  path: "/matrix",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["analytics"],
  // Android-excluded: no Android consumer found (grepped `apps/android` for "matrix" — only the
  // same stale doc mention as student-stats, no Kotlin call site). Keep TS-only.
  clientTargets: ["typescript"],
  request: { query: subjectIdQuerySchema },
  responses: {
    200: { json: attendanceMatrixSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const manualAttendanceContract = defineContract({
  operationId: "attendanceManualAdd",
  tags: ["attendance"],
  method: "post",
  path: "/manual",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  // Android-excluded (codegen limitation, not a behavior change): the 201 response's
  // `student`/`session` fields are `.loose()` (intentional — preserves the documented
  // leaky-row behavior, see attendanceResponses.ts) and each also has a nested enum
  // sub-schema (attendanceSessionSchema.sessionType). The Kotlin (jvm-retrofit2) generator
  // can't represent "additionalProperties + nested enum" together — it emits a malformed
  // double `HashMap<...>()()` superclass that fails to compile. Same failure class as
  // session's sessionGenerate/sessionInvalidate (see MIGRATIONPLAN.md). Android still calls
  // this route via the hand-written AssistantApi.manualAttendance(); wiring it to a generated
  // client is blocked until this is revisited.
  clientTargets: ["typescript"],
  request: { body: manualAttendanceBodySchema, contentType: "application/json" },
  responses: {
    201: { json: manualAttendanceResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const manualBulkAttendanceContract = defineContract({
  operationId: "attendanceManualBulkAdd",
  tags: ["attendance"],
  method: "post",
  path: "/manual-bulk",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: manualBulkAttendanceBodySchema, contentType: "application/json" },
  responses: {
    201: { json: manualBulkAttendanceResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deleteAttendanceContract = defineContract({
  operationId: "attendanceDelete",
  tags: ["attendance"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: attendanceIdParamSchema, query: subjectIdQuerySchema },
  responses: {
    200: { json: deleteAttendanceMessageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const attendanceContractManifest = defineContractRouter({
  prefix: "/attendance",
  routes: [
    scanAttendanceContract,
    myAttendanceContract,
    myAllAttendanceContract,
    myQrTokenContract,
    scanStudentContract,
    attendanceBySessionContract,
    allAttendanceContract,
    attendanceStatsContract,
    studentStatsContract,
    attendanceMatrixContract,
    attendanceWeeklyTrendContract,
    attendanceHeatmapContract,
    manualAttendanceContract,
    manualBulkAttendanceContract,
    deleteAttendanceContract,
  ],
});
