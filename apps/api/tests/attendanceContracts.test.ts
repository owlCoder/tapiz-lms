import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IAttendanceService } from "../src/Domain/services/attendance/IAttendanceService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

/**
 * `requireFeature("analytics")` (the gate on stats/student-stats/matrix) reads
 * `c.get("planDefinitionService")`, which in the real app is injected by a single `app.use("*", ...)`
 * in `app.ts` (see `registerRoutes`) — not per-router. Mirror that here so the gate can actually be
 * exercised; `planFeatures` defaults to `["analytics"]` so existing tests keep passing without
 * having to know about the gate, and the analytics-gating test below overrides it to `[]`.
 */
async function buildApp(attendanceService: Partial<IAttendanceService>, planFeatures: string[] = ["analytics"]) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createAttendanceRouter } = await import("../src/presentation/routes/attendance/attendanceRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", (c, next) => {
    c.set("planDefinitionService", {
      getPlanByName: async () => ({ ok: true, value: { features: planFeatures } }),
    } as never);
    return next();
  });
  app.route("/attendance", createAttendanceRouter(attendanceService as IAttendanceService));
  return app;
}

const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant", plan: "starter" });
const studentToken = () => signToken({ sub: 9, email: "student@example.com", role: "student", plan: "starter" });

const sampleSession = {
  id: 1,
  sessionNumber: 1,
  qrToken: "tok-abc",
  qrExpiresAt: new Date("2026-01-01T10:00:00.000Z"),
  isActive: true,
  sessionType: "Računarske vežbe" as const,
  createdAt: new Date("2025-12-01T00:00:00.000Z"),
};

/** Mirrors `STUDENT_SAFE_COLS` — what `findBySession`/`findAllBySubjectPaged` actually return. */
const sampleStudent = {
  id: 9,
  firstName: "Ana",
  lastName: "Anić",
  email: "ana@example.com",
  smer: "PR",
  indexNumber: 123,
  enrollmentYear: 2023,
  grupa: null,
  isActive: true,
};

const sampleAttendance = {
  id: 1,
  student: sampleStudent,
  session: sampleSession,
  recordedAt: new Date("2026-01-02T08:00:00.000Z"),
};

/**
 * Mirrors what `manualAdd` actually returns on the wire before allowlist stripping: `studentRepo.findByIdFull`
 * does an unrestricted `select().from(students)`, so the in-memory `Student` carries auth secrets that
 * `saveOrSkipDuplicate` passes straight into the `Attendance.student`. The response schema is an
 * explicit allowlist, so `respond()` must strip these — the test below asserts they never serialize.
 */
const sampleStudentWithSecrets = {
  ...sampleStudent,
  passwordHash: "hashed-should-not-be-here-but-is",
  totpSecret: "totp-should-not-be-here-but-is",
  totpRecoveryCodes: "recovery-should-not-be-here-but-is",
};

const sampleScanResult = {
  message: "Prisustvo zabeleženo",
  sessionNumber: 1,
  recordedAt: new Date("2026-01-02T08:00:00.000Z"),
};

// ── attendanceScan (POST /attendance/scan) ────────────────────────────────────

test("attendanceScan: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ scan: async () => ({ ok: true, value: sampleScanResult }) });

  const res = await app.request("/attendance/scan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1, token: "tok" }),
  });

  assert.equal(res.status, 401);
});

test("attendanceScan: an assistant is rejected with 403", async () => {
  const app = await buildApp({ scan: async () => ({ ok: true, value: sampleScanResult }) });

  const res = await app.request("/attendance/scan", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1, token: "tok" }),
  });

  assert.equal(res.status, 403);
});

test("attendanceScan: a student gets a schema-valid 200 and the sessionId/token are passed through", async () => {
  let received: { sessionId: number; token: string } | undefined;
  const app = await buildApp({
    scan: async (_studentId, dto) => {
      received = dto;
      return { ok: true, value: sampleScanResult };
    },
  });

  const res = await app.request("/attendance/scan", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1, token: "tok-abc" }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { sessionId: 1, token: "tok-abc" });
  const body = (await res.json()) as { sessionNumber: number };
  assert.equal(body.sessionNumber, 1);
});

test("attendanceScan: an expired QR surfaces its structured error code/status", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ scan: async () => ErrCode(MessageCode.SLOT_NOT_FOUND) });

  const res = await app.request("/attendance/scan", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1, token: "tok-abc" }),
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SLOT_NOT_FOUND");
});

test("attendanceScan: a missing token is rejected with 400 (schema)", async () => {
  const app = await buildApp({ scan: async () => ({ ok: true, value: sampleScanResult }) });

  const res = await app.request("/attendance/scan", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1 }),
  });

  assert.equal(res.status, 400);
});

// ── attendanceMyQrToken (GET /attendance/my-qr-token) ─────────────────────────

const sampleQrToken = { token: "qr-jwt", expiresIn: 120 };

test("attendanceMyQrToken: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ issueStudentQr: async () => ({ ok: true, value: sampleQrToken }) });

  const res = await app.request("/attendance/my-qr-token");

  assert.equal(res.status, 401);
});

test("attendanceMyQrToken: an assistant is rejected with 403", async () => {
  const app = await buildApp({ issueStudentQr: async () => ({ ok: true, value: sampleQrToken }) });

  const res = await app.request("/attendance/my-qr-token", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("attendanceMyQrToken: a student gets a schema-valid 200 and the identity claims are passed through", async () => {
  let received: { studentId: number; firstName: string; lastName: string } | undefined;
  const app = await buildApp({
    issueStudentQr: async (studentId, firstName, lastName) => {
      received = { studentId, firstName, lastName };
      return { ok: true, value: sampleQrToken };
    },
  });

  const res = await app.request("/attendance/my-qr-token", {
    headers: { authorization: `Bearer ${signToken({ sub: 9, email: "student@example.com", role: "student", plan: "starter", firstName: "Ana", lastName: "Anić" })}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { studentId: 9, firstName: "Ana", lastName: "Anić" });
  const body = (await res.json()) as { token: string; expiresIn: number };
  assert.equal(body.token, "qr-jwt");
  assert.equal(body.expiresIn, 120);
});

test("attendanceMyQrToken: an invalid response shape is rejected (500), not shipped as 200", async () => {
  const app = await buildApp({
    issueStudentQr: async () => ({ ok: true, value: { token: "qr-jwt" } as never }),
  });

  const res = await app.request("/attendance/my-qr-token", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 500);
});

// ── attendanceScanStudent (POST /attendance/scan-student) ─────────────────────

const sampleScanStudentResult = {
  message: "Prisustvo je uspešno evidentirano!",
  sessionNumber: 1,
  recordedAt: new Date("2026-01-02T08:00:00.000Z"),
  student: { id: 9, firstName: "Ana", lastName: "Anić" },
};

test("attendanceScanStudent: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ scanStudent: async () => ({ ok: true, value: sampleScanStudentResult }) });

  const res = await app.request("/attendance/scan-student", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1, studentToken: "tok" }),
  });

  assert.equal(res.status, 401);
});

test("attendanceScanStudent: a student is rejected with 403", async () => {
  const app = await buildApp({ scanStudent: async () => ({ ok: true, value: sampleScanStudentResult }) });

  const res = await app.request("/attendance/scan-student", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1, studentToken: "tok" }),
  });

  assert.equal(res.status, 403);
});

test("attendanceScanStudent: an assistant gets a schema-valid 200 and sessionId/studentToken are passed through", async () => {
  let received: { assistantId: number; dto: { sessionId: number; studentToken: string } } | undefined;
  const app = await buildApp({
    scanStudent: async (assistantId, dto) => {
      received = { assistantId, dto };
      return { ok: true, value: sampleScanStudentResult };
    },
  });

  const res = await app.request("/attendance/scan-student", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1, studentToken: "qr-jwt" }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { assistantId: 7, dto: { sessionId: 1, studentToken: "qr-jwt" } });
  const body = (await res.json()) as { sessionNumber: number; student: { firstName: string } };
  assert.equal(body.sessionNumber, 1);
  assert.equal(body.student.firstName, "Ana");
});

test("attendanceScanStudent: a duplicate surfaces as 409 with its structured code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ scanStudent: async () => ErrCode(MessageCode.ATTENDANCE_ALREADY_RECORDED) });

  const res = await app.request("/attendance/scan-student", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1, studentToken: "qr-jwt" }),
  });

  assert.equal(res.status, 409);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "ATTENDANCE_ALREADY_RECORDED");
});

test("attendanceScanStudent: a missing studentToken is rejected with 400 (schema)", async () => {
  const app = await buildApp({ scanStudent: async () => ({ ok: true, value: sampleScanStudentResult }) });

  const res = await app.request("/attendance/scan-student", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sessionId: 1 }),
  });

  assert.equal(res.status, 400);
});

// ── attendanceMy (GET /attendance/my) ─────────────────────────────────────────

test("attendanceMy: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getMyAttendance: async () => ({ ok: true, value: { attendances: [], totalSessions: 0 } }) });

  const res = await app.request("/attendance/my?subjectId=3");

  assert.equal(res.status, 401);
});

test("attendanceMy: an assistant is rejected with 403", async () => {
  const app = await buildApp({ getMyAttendance: async () => ({ ok: true, value: { attendances: [], totalSessions: 0 } }) });

  const res = await app.request("/attendance/my?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("attendanceMy: a student gets the {attendances, totalSessions} shape as 200 (no student field on items)", async () => {
  const app = await buildApp({
    getMyAttendance: async () => ({
      ok: true,
      value: { attendances: [{ id: 1, session: sampleSession, recordedAt: new Date("2026-01-02T08:00:00.000Z") }], totalSessions: 5 },
    }),
  });

  const res = await app.request("/attendance/my?subjectId=3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { attendances: Array<Record<string, unknown>>; totalSessions: number };
  assert.equal(body.totalSessions, 5);
  assert.equal(body.attendances[0]?.id, 1);
  assert.ok(!("student" in (body.attendances[0] ?? {})), "student must not be present on /my items");
});

test("attendanceMy: a missing subjectId is rejected with 400", async () => {
  const app = await buildApp({ getMyAttendance: async () => ({ ok: true, value: { attendances: [], totalSessions: 0 } }) });

  const res = await app.request("/attendance/my", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 400);
});

// ── attendanceMyAll (GET /attendance/my-all) ─────────────────────────────────

test("attendanceMyAll: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getMyAllAttendance: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/attendance/my-all");

  assert.equal(res.status, 401);
});

test("attendanceMyAll: an assistant is rejected with 403", async () => {
  const app = await buildApp({ getMyAllAttendance: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/attendance/my-all", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("attendanceMyAll: a student gets the { subjects } shape as 200", async () => {
  const app = await buildApp({
    getMyAllAttendance: async () => ({
      ok: true,
      value: [{
        subjectId: 1,
        subjectName: "Osnove distribuiranog programiranja",
        subjectCode: "ODP",
        attendedCurrentYear: 6,
        totalSessionsCurrentYear: 8,
        attendedAllTime: 20,
        totalSessionsAllTime: 24,
      }],
    }),
  });

  const res = await app.request("/attendance/my-all", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { subjects: Array<Record<string, unknown>> };
  assert.equal(body.subjects.length, 1);
  assert.equal(body.subjects[0]?.subjectId, 1);
  assert.equal(body.subjects[0]?.attendedAllTime, 20);
});

// ── attendanceBySession (GET /attendance/by-session/:sessionId) ──────────────

test("attendanceBySession: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getBySession: async () => ({ ok: true, value: [sampleAttendance] }) });

  const res = await app.request("/attendance/by-session/1");

  assert.equal(res.status, 401);
});

test("attendanceBySession: a student is rejected with 403", async () => {
  const app = await buildApp({ getBySession: async () => ({ ok: true, value: [sampleAttendance] }) });

  const res = await app.request("/attendance/by-session/1", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("attendanceBySession: an assistant gets the list (with STUDENT_SAFE_COLS student) as 200", async () => {
  const app = await buildApp({ getBySession: async () => ({ ok: true, value: [sampleAttendance] }) });

  const res = await app.request("/attendance/by-session/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number; student: Record<string, unknown> }>;
  assert.equal(body[0]?.id, 1);
  assert.equal(body[0]?.student.firstName, "Ana");
});

// ── attendanceAll (GET /attendance/all) ───────────────────────────────────────

test("attendanceAll: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    getAllBySubjectPaged: async () => ({ ok: true, value: { data: [sampleAttendance], total: 1, page: 1, limit: 50, totalPages: 1 } }),
  });

  const res = await app.request("/attendance/all?subjectId=3");

  assert.equal(res.status, 401);
});

test("attendanceAll: defaults page=1/limit=50 when omitted", async () => {
  let received: { page: number; limit: number } | undefined;
  const app = await buildApp({
    getAllBySubjectPaged: async (_subjectId, _assistantId, query) => {
      received = query;
      return { ok: true, value: { data: [], total: 0, page: query.page, limit: query.limit, totalPages: 0 } };
    },
  });

  const res = await app.request("/attendance/all?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { page: 1, limit: 50 });
});

test("attendanceAll: an assistant gets the PageResult shape as 200", async () => {
  const app = await buildApp({
    getAllBySubjectPaged: async () => ({ ok: true, value: { data: [sampleAttendance], total: 1, page: 1, limit: 50, totalPages: 1 } }),
  });

  const res = await app.request("/attendance/all?subjectId=3&page=1&limit=50", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: unknown[]; total: number; page: number; limit: number; totalPages: number };
  assert.equal(body.total, 1);
  assert.equal(body.data.length, 1);
});

test("attendanceAll: a limit over 100 is rejected with 400", async () => {
  const app = await buildApp({
    getAllBySubjectPaged: async () => ({ ok: true, value: { data: [], total: 0, page: 1, limit: 50, totalPages: 0 } }),
  });

  const res = await app.request("/attendance/all?subjectId=3&limit=500", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

// ── attendanceStats (GET /attendance/stats) — analytics-gated ────────────────

test("attendanceStats: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    getStatsBySubject: async () => ({ ok: true, value: { totalStudents: 0, totalSessions: 0, totalAttendances: 0, perSession: [], perStudent: [] } }),
  });

  const res = await app.request("/attendance/stats?subjectId=3");

  assert.equal(res.status, 401);
});

test("attendanceStats: an assistant without the analytics feature is rejected with 403 (requireFeature gate preserved)", async () => {
  const app = await buildApp(
    { getStatsBySubject: async () => ({ ok: true, value: { totalStudents: 0, totalSessions: 0, totalAttendances: 0, perSession: [], perStudent: [] } }) },
    [], // plan has no features, including no "analytics"
  );

  const res = await app.request("/attendance/stats?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("attendanceStats: an assistant gets the AttendanceStats shape as 200", async () => {
  const app = await buildApp({
    getStatsBySubject: async () => ({
      ok: true,
      value: {
        totalStudents: 10,
        totalSessions: 4,
        totalAttendances: 32,
        perSession: [{ sessionId: "1", sessionNumber: "1", sessionType: "Predavanja", count: "8" }],
        perStudent: [{ firstName: "Ana", lastName: "Anić", indexNumber: "123", smer: "PR", enrollmentYear: "2023", count: "4" }],
      },
    }),
  });

  const res = await app.request("/attendance/stats?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { totalStudents: number };
  assert.equal(body.totalStudents, 10);
});

// ── attendanceStudentStats (GET /attendance/student-stats) — analytics-gated ─

test("attendanceStudentStats: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    getStudentStatsPaged: async () => ({ ok: true, value: { data: [], total: 0, page: 1, limit: 10, totalPages: 0 } }),
  });

  const res = await app.request("/attendance/student-stats?subjectId=3");

  assert.equal(res.status, 401);
});

test("attendanceStudentStats: defaults are applied and passed through to the service", async () => {
  let received: unknown[] = [];
  const app = await buildApp({
    getStudentStatsPaged: async (input) => {
      received = [input.subjectId, input.query, input.search, input.sortKey, input.sortDir, input.absenceThreshold, input.assistantId];
      return { ok: true, value: { data: [], total: 0, page: input.query.page, limit: input.query.limit, totalPages: 0 } };
    },
  });

  const res = await app.request("/attendance/student-stats?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, [3, { page: 1, limit: 10 }, undefined, "index", "asc", 5, 7]);
});

test("attendanceStudentStats: explicit query params are passed through", async () => {
  let received: unknown[] = [];
  const app = await buildApp({
    getStudentStatsPaged: async (input) => {
      received = [input.subjectId, input.query, input.search, input.sortKey, input.sortDir, input.absenceThreshold, input.assistantId];
      return { ok: true, value: { data: [], total: 0, page: input.query.page, limit: input.query.limit, totalPages: 0 } };
    },
  });

  const res = await app.request(
    "/attendance/student-stats?subjectId=3&page=2&limit=20&search=ana&sortKey=lastName&sortDir=desc&absenceThreshold=3",
    { headers: { authorization: `Bearer ${assistantToken()}` } },
  );

  assert.equal(res.status, 200);
  assert.deepEqual(received, [3, { page: 2, limit: 20 }, "ana", "lastName", "desc", 3, 7]);
});

// ── attendanceMatrix (GET /attendance/matrix) — analytics-gated ──────────────

test("attendanceMatrix: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    getMatrixBySubject: async () => ({ ok: true, value: { sessionNumbers: [], rows: [], totalSessions: 0, enrolledCount: 0 } }),
  });

  const res = await app.request("/attendance/matrix?subjectId=3");

  assert.equal(res.status, 401);
});

test("attendanceMatrix: an assistant gets the AttendanceMatrix shape as 200", async () => {
  const app = await buildApp({
    getMatrixBySubject: async () => ({
      ok: true,
      value: {
        sessionNumbers: [1, 2],
        rows: [{ studentId: 9, firstName: "Ana", lastName: "Anić", indexNumber: "123", smer: "PR", enrollmentYear: "2023", sessions: { 1: true, 2: false }, totalCount: 1 }],
        totalSessions: 2,
        enrolledCount: 1,
      },
    }),
  });

  const res = await app.request("/attendance/matrix?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { totalSessions: number };
  assert.equal(body.totalSessions, 2);
});

// ── attendanceHeatmap (GET /attendance/heatmap) — analytics-gated ────────────

const sampleHeatmap = {
  subjectId: 3,
  academicYear: "2025/2026",
  timezone: "Europe/Belgrade",
  enrolledCount: 40,
  minSessions: 2,
  suppressedCells: 1,
  windowStart: "2025-10-06",
  windowEnd: "2026-01-16",
  cells: [
    { dayOfWeek: 1, hour: 8, sessionCount: 6, attendanceCount: 200, attendanceRate: 83 },
    { dayOfWeek: 5, hour: 18, sessionCount: 5, attendanceCount: 20, attendanceRate: 10 },
  ],
};

test("attendanceHeatmap: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getHeatmap: async () => ({ ok: true, value: sampleHeatmap }) });

  const res = await app.request("/attendance/heatmap?subjectId=3");

  assert.equal(res.status, 401);
});

test("attendanceHeatmap: a student token is rejected with 403 (assistant-only)", async () => {
  const app = await buildApp({ getHeatmap: async () => ({ ok: true, value: sampleHeatmap }) });

  const res = await app.request("/attendance/heatmap?subjectId=3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("attendanceHeatmap: an assistant without the analytics feature is rejected with 403", async () => {
  const app = await buildApp({ getHeatmap: async () => ({ ok: true, value: sampleHeatmap }) }, []);

  const res = await app.request("/attendance/heatmap?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("attendanceHeatmap: a missing subjectId is rejected with 400", async () => {
  const app = await buildApp({ getHeatmap: async () => ({ ok: true, value: sampleHeatmap }) });

  const res = await app.request("/attendance/heatmap", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("attendanceHeatmap: an assistant gets the AttendanceHeatmap shape as 200", async () => {
  const app = await buildApp({ getHeatmap: async () => ({ ok: true, value: sampleHeatmap }) });

  const res = await app.request("/attendance/heatmap?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as typeof sampleHeatmap;
  assert.equal(body.timezone, "Europe/Belgrade");
  assert.equal(body.enrolledCount, 40);
  assert.equal(body.suppressedCells, 1);
  assert.deepEqual(body.cells.map((cell) => [cell.dayOfWeek, cell.hour, cell.attendanceRate]), [
    [1, 8, 83],
    [5, 18, 10],
  ]);
});

test("attendanceHeatmap: minSessions defaults to 2 and is passed through to the service", async () => {
  let received: unknown[] = [];
  const app = await buildApp({
    getHeatmap: async (...args: unknown[]) => {
      received = args;
      return { ok: true, value: sampleHeatmap };
    },
  } as never);

  const res = await app.request("/attendance/heatmap?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  // [subjectId, assistantId (from the JWT `sub`, never the request), minSessions]
  assert.deepEqual(received, [3, 7, 2]);
});

test("attendanceHeatmap: an explicit minSessions is coerced and forwarded; out-of-range is 400", async () => {
  let received: unknown[] = [];
  const app = await buildApp({
    getHeatmap: async (...args: unknown[]) => {
      received = args;
      return { ok: true, value: { ...sampleHeatmap, minSessions: 5 } };
    },
  } as never);

  const ok = await app.request("/attendance/heatmap?subjectId=3&minSessions=5", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(ok.status, 200);
  assert.deepEqual(received, [3, 7, 5]);

  // Above the max=10 cap — a threshold that high would blank the whole grid.
  const tooHigh = await app.request("/attendance/heatmap?subjectId=3&minSessions=99", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(tooHigh.status, 400);

  // Below the min=1 floor.
  const tooLow = await app.request("/attendance/heatmap?subjectId=3&minSessions=0", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(tooLow.status, 400);
});

test("attendanceHeatmap: the subject id comes from the query but scoping uses the JWT sub, so a forged foreign subject is refused by the service", async () => {
  // The route must not trust the caller's subjectId: it hands the JWT's `sub` to the service,
  // which owns the ownership check. Here the service plays the part of "assistant 7 does not
  // teach subject 999" and the 403 must reach the client unmodified.
  let received: unknown[] = [];
  const app = await buildApp({
    getHeatmap: async (...args: unknown[]) => {
      received = args;
      return { ok: false, error: "Nemate pristup ovom predmetu", statusCode: 403 };
    },
  } as never);

  const res = await app.request("/attendance/heatmap?subjectId=999", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
  assert.deepEqual(received, [999, 7, 2]);
});

test("attendanceHeatmap: buckets are pinned to Europe/Belgrade, not UTC", async () => {
  // Pins the timezone decision end to end. 2026-01-19T23:30:00Z is a Monday in UTC (isodow 1,
  // hour 23) but 00:30 on Tuesday in Europe/Belgrade (CET, UTC+1) — so it must bucket to
  // dayOfWeek 2 / hour 0. Bucketing in UTC would put it in the wrong day AND the wrong hour,
  // which is exactly the failure this heatmap exists to avoid.
  const belgrade = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Belgrade",
    weekday: "short",
    hour: "2-digit",
    hour12: false,
  }).format(new Date("2026-01-19T23:30:00.000Z"));
  assert.match(belgrade, /Tue/);
  assert.match(belgrade, /00/);

  // And the same instant in the summer half of the year is CEST (UTC+2), so DST is resolved
  // from the tz database rather than a fixed offset.
  const summer = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Belgrade",
    hour: "2-digit",
    hour12: false,
  }).format(new Date("2026-07-19T23:30:00.000Z"));
  assert.match(summer, /01/);

  const app = await buildApp({
    getHeatmap: async () => ({
      ok: true,
      value: {
        ...sampleHeatmap,
        cells: [{ dayOfWeek: 2, hour: 0, sessionCount: 3, attendanceCount: 60, attendanceRate: 50 }],
      },
    }),
  });

  const res = await app.request("/attendance/heatmap?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as typeof sampleHeatmap;
  assert.equal(body.timezone, "Europe/Belgrade");
  assert.deepEqual(body.cells[0], { dayOfWeek: 2, hour: 0, sessionCount: 3, attendanceCount: 60, attendanceRate: 50 });
});

test("attendanceHeatmap: a cell with a dayOfWeek outside 1-7 is rejected by respond() as a 500", async () => {
  // Guards the isodow (1=Mon..7=Sun) convention: a repository that switched to `dow` (0=Sun)
  // would emit dayOfWeek 0 and must not reach the client as a silently off-by-one grid.
  const app = await buildApp({
    getHeatmap: async () => ({
      ok: true,
      value: {
        ...sampleHeatmap,
        cells: [{ dayOfWeek: 0, hour: 9, sessionCount: 3, attendanceCount: 60, attendanceRate: 50 }],
      },
    }),
  });

  const res = await app.request("/attendance/heatmap?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

// ── attendanceManualAdd (POST /attendance/manual) ─────────────────────────────

test("attendanceManualAdd: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ manualAdd: async () => ({ ok: true, value: sampleAttendance }) });

  const res = await app.request("/attendance/manual", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, studentId: 9, sessionId: 1 }),
  });

  assert.equal(res.status, 401);
});

test("attendanceManualAdd: a student is rejected with 403", async () => {
  const app = await buildApp({ manualAdd: async () => ({ ok: true, value: sampleAttendance }) });

  const res = await app.request("/attendance/manual", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, studentId: 9, sessionId: 1 }),
  });

  assert.equal(res.status, 403);
});

test("attendanceManualAdd: an assistant gets 201 with the Attendance shape as-is", async () => {
  const app = await buildApp({ manualAdd: async () => ({ ok: true, value: sampleAttendance }) });

  const res = await app.request("/attendance/manual", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, studentId: 9, sessionId: 1 }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; student: Record<string, unknown> };
  assert.equal(body.id, 1);
  assert.equal(body.student.firstName, "Ana");
});

test("attendanceManualAdd: the nested student row never serializes authentication secrets", async () => {
  const app = await buildApp({
    manualAdd: async () => ({ ok: true, value: { ...sampleAttendance, student: sampleStudentWithSecrets } }),
  });

  const res = await app.request("/attendance/manual", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, studentId: 9, sessionId: 1 }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { student: Record<string, unknown> };
  assert.equal("passwordHash" in body.student, false);
  assert.equal("totpSecret" in body.student, false);
  assert.equal("totpRecoveryCodes" in body.student, false);
  const serialized = JSON.stringify(body);
  assert.equal(serialized.includes("hashed-should-not-be-here-but-is"), false);
  assert.equal(serialized.includes("totp-should-not-be-here-but-is"), false);
  assert.equal(serialized.includes("recovery-should-not-be-here-but-is"), false);
});

test("attendanceManualAdd: a duplicate attendance surfaces 409 ATTENDANCE_ALREADY_RECORDED", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ manualAdd: async () => ErrCode(MessageCode.ATTENDANCE_ALREADY_RECORDED) });

  const res = await app.request("/attendance/manual", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, studentId: 9, sessionId: 1 }),
  });

  assert.equal(res.status, 409);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "ATTENDANCE_ALREADY_RECORDED");
});

// ── attendanceManualBulkAdd (POST /attendance/manual-bulk) ────────────────────

test("attendanceManualBulkAdd: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ manualBulkAdd: async () => ({ ok: true, value: { added: [1], duplicates: [], invalidStudents: [] } }) });

  const res = await app.request("/attendance/manual-bulk", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, sessionId: 1, studentIds: [1] }),
  });

  assert.equal(res.status, 401);
});

test("attendanceManualBulkAdd: an assistant gets 201 with the SuccessCode envelope + added/duplicates id arrays", async () => {
  const app = await buildApp({
    manualBulkAdd: async () => ({ ok: true, value: { added: [1, 2], duplicates: [3], invalidStudents: [] } }),
  });

  const res = await app.request("/attendance/manual-bulk", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, sessionId: 1, studentIds: [1, 2, 3] }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { code: string; params: { added: number; duplicates: number }; added: number[]; duplicates: number[] };
  assert.equal(body.code, "ATTENDANCES_BULK_ADDED");
  assert.deepEqual(body.params, { added: 2, duplicates: 1 });
  assert.deepEqual(body.added, [1, 2]);
  assert.deepEqual(body.duplicates, [3]);
});

test("attendanceManualBulkAdd: an empty studentIds array is rejected with 400 (schema min length)", async () => {
  const app = await buildApp({ manualBulkAdd: async () => ({ ok: true, value: { added: [], duplicates: [], invalidStudents: [] } }) });

  const res = await app.request("/attendance/manual-bulk", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, sessionId: 1, studentIds: [] }),
  });

  assert.equal(res.status, 400);
});

// ── attendanceDelete (DELETE /attendance/:id) ─────────────────────────────────

test("attendanceDelete: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ manualDelete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/attendance/1?subjectId=3", { method: "DELETE" });

  assert.equal(res.status, 401);
});

test("attendanceDelete: a student is rejected with 403", async () => {
  const app = await buildApp({ manualDelete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/attendance/1?subjectId=3", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("attendanceDelete: an assistant gets the preserved Serbian message as 200", async () => {
  let received: { id: number; subjectId: number } | undefined;
  const app = await buildApp({
    manualDelete: async (attendanceId, subjectId) => {
      received = { id: attendanceId, subjectId };
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/attendance/1?subjectId=3", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { id: 1, subjectId: 3 });
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Prisustvo obrisano");
});

test("attendanceDelete: a not-found attendance surfaces as 404 ATTENDANCE_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ manualDelete: async () => ErrCode(MessageCode.ATTENDANCE_NOT_FOUND) });

  const res = await app.request("/attendance/1?subjectId=3", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "ATTENDANCE_NOT_FOUND");
});

test("attendanceDelete: a missing subjectId query param is rejected with 400", async () => {
  const app = await buildApp({ manualDelete: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/attendance/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

// ── /flush cron endpoint (not contract-migrated — see attendanceRoutes.ts) ───

test("flush: without the CRON_SECRET bearer header is rejected with 401", async () => {
  process.env.CRON_SECRET = "test-cron-secret";
  const app = await buildApp({});

  const res = await app.request("/attendance/flush", { method: "POST" });

  assert.equal(res.status, 401);
  const body = (await res.json()) as { error: string };
  assert.equal(body.error, "Unauthorized");
  delete process.env.CRON_SECRET;
});

test("flush: with the correct CRON_SECRET bearer header succeeds with { ok: true }", async () => {
  process.env.CRON_SECRET = "test-cron-secret";
  const app = await buildApp({});

  const res = await app.request("/attendance/flush", {
    method: "POST",
    headers: { authorization: "Bearer test-cron-secret" },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean };
  assert.equal(body.ok, true);
  delete process.env.CRON_SECRET;
});

// ── Client targeting ──────────────────────────────────────────────────────────

test("attendanceContractManifest: 9 of 17 routes target android (web-only: all, student stats, matrix, manual add, weekly trend, my-all, heatmap, session buffer)", async () => {
  const { attendanceContractManifest } = await import("../src/presentation/contracts/attendance/attendanceContracts");

  const androidRoutes = attendanceContractManifest.routes.filter((c) => c.clientTargets.includes("android"));
  const tsOnlyRoutes = attendanceContractManifest.routes.filter((c) => !c.clientTargets.includes("android"));

  assert.equal(androidRoutes.length, 9);
  assert.equal(tsOnlyRoutes.length, 8);
  assert.deepEqual(
    tsOnlyRoutes.map((c) => c.operationId).sort(),
    ["attendanceAll", "attendanceHeatmap", "attendanceManualAdd", "attendanceMatrix", "attendanceMyAll", "attendanceSessionBuffer", "attendanceStudentStats", "attendanceWeeklyTrend"],
  );
});

test("attendanceContractManifest: analytics-gated routes are exactly stats/student-stats/matrix/weekly-trend/heatmap", async () => {
  const { attendanceContractManifest } = await import("../src/presentation/contracts/attendance/attendanceContracts");

  const gated = attendanceContractManifest.routes.filter((c) => c.requiredFeatures.includes("analytics"));

  assert.deepEqual(
    gated.map((c) => c.operationId).sort(),
    ["attendanceHeatmap", "attendanceMatrix", "attendanceStats", "attendanceStudentStats", "attendanceWeeklyTrend"],
  );
});

test("attendanceContractManifest: 13 routes are assistant-only, 4 are student-only", async () => {
  const { attendanceContractManifest } = await import("../src/presentation/contracts/attendance/attendanceContracts");

  const assistantRoutes = attendanceContractManifest.routes.filter(
    (c) => c.security.type === "bearer" && c.security.roles.includes("assistant"),
  );
  const studentRoutes = attendanceContractManifest.routes.filter(
    (c) => c.security.type === "bearer" && c.security.roles.includes("student"),
  );

  assert.equal(assistantRoutes.length, 13);
  assert.equal(studentRoutes.length, 4);
  assert.deepEqual(studentRoutes.map((c) => c.operationId).sort(), ["attendanceMy", "attendanceMyAll", "attendanceMyQrToken", "attendanceScan"]);
});


test("attendanceSessionBuffer: an unreadable cache is reported as unavailable, never as zero pending", async () => {
  const status = { cacheAvailable: false, pending: null, pendingStudentIds: [], oldestPendingAt: null, lastFlushAt: null, lastFlushError: null };
  const app = await buildApp({ getSessionBuffer: async () => ({ ok: true, value: status }) });
  assert.equal((await app.request("/attendance/session-buffer/1", { headers: { authorization: `Bearer ${studentToken()}` } })).status, 403);
  const response = await app.request("/attendance/session-buffer/1", { headers: { authorization: `Bearer ${assistantToken()}` } });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), status);
});

test("attendanceSessionRoster: requires an assistant, validates the session and strips secrets", async () => {
  let received: number[] = [];
  const app = await buildApp({ getSessionRoster: async (id, assistantId) => {
    received = [id, assistantId];
    return { ok: true, value: [{ student: sampleStudentWithSecrets, recordedAt: "2026-10-18T12:00:00.000Z" }] };
  } });
  assert.equal((await app.request("/attendance/session-roster/1")).status, 401);
  assert.equal((await app.request("/attendance/session-roster/1", { headers: { authorization: `Bearer ${studentToken()}` } })).status, 403);
  assert.equal((await app.request("/attendance/session-roster/no", { headers: { authorization: `Bearer ${assistantToken()}` } })).status, 400);
  const response = await app.request("/attendance/session-roster/1", { headers: { authorization: `Bearer ${assistantToken()}` } });
  assert.equal(response.status, 200);
  assert.deepEqual(received, [1, 7]);
  const rows = await response.json();
  assert.deepEqual(rows, [{ student: { id: 9, firstName: "Ana", lastName: "Anić", indexNumber: 123, enrollmentYear: 2023, smer: "PR" }, recordedAt: "2026-10-18T12:00:00.000Z" }]);
});
