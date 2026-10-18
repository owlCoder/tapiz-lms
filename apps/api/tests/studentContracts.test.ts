import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IStudentBaseService } from "../src/Domain/services/student/IStudentBaseService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(studentService: Partial<IStudentBaseService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createStudentRouter } = await import("../src/presentation/routes/student/studentRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/students", createStudentRouter(studentService as IStudentBaseService));
  return app;
}

const assistantToken = (facultyId: number | null = 3) =>
  signToken({ sub: 7, email: "assistant@example.com", role: "assistant", facultyId });
const studentToken = (sub = 5) => signToken({ sub, email: "student@example.com", role: "student" });

const sampleFilterOptions = { smerOptions: ["IT", "MM"], enrollmentYearOptions: [2024, 2023] };

const samplePublicStudent = {
  id: 1,
  smer: "IT",
  indexNumber: 123,
  enrollmentYear: 2024,
  lastName: "Petrović",
  firstName: "Marko",
  email: "marko@example.com",
  isActive: true,
  isApproved: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  grupa: 1,
  universityId: 1,
  facultyId: 3,
};

const samplePage = { data: [samplePublicStudent], total: 1, page: 1, limit: 20, totalPages: 1 };

const sampleFullStudent = {
  ...samplePublicStudent,
  passwordHash: "hashed",
  twoFactorEnabled: false,
  twoFactorMethod: "email",
  totpSecret: "totp-secret-value",
  totpRecoveryCodes: "recovery-codes-value",
  allowDuplicateIndex: false,
};

// ── studentFilterOptions ─────────────────────────────────────────────────────

test("studentFilterOptions: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getFilterOptions: async () => ({ ok: true, value: sampleFilterOptions }) });

  const res = await app.request("/students/filter-options");

  assert.equal(res.status, 401);
});

test("studentFilterOptions: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ getFilterOptions: async () => ({ ok: true, value: sampleFilterOptions }) });

  const res = await app.request("/students/filter-options", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("studentFilterOptions: an assistant with a faculty gets a schema-valid 200", async () => {
  const app = await buildApp({ getFilterOptions: async () => ({ ok: true, value: sampleFilterOptions }) });

  const res = await app.request("/students/filter-options", {
    headers: { authorization: `Bearer ${assistantToken(3)}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { smerOptions: string[] };
  assert.deepEqual(body.smerOptions, ["IT", "MM"]);
});

test("studentFilterOptions: an assistant without a facultyId gets the NO_FACULTY_ASSIGNED 400 guard", async () => {
  const app = await buildApp({ getFilterOptions: async () => ({ ok: true, value: sampleFilterOptions }) });

  const res = await app.request("/students/filter-options", {
    headers: { authorization: `Bearer ${assistantToken(null)}` },
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
});

test("studentFilterOptions: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getFilterOptions: async () => ({ ok: true, value: { smerOptions: "not-an-array" as never, enrollmentYearOptions: [] } }),
  });

  const res = await app.request("/students/filter-options", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("studentFilterOptions: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getFilterOptions: async () => Err("boom", 500) });

  const res = await app.request("/students/filter-options", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

// ── studentList ───────────────────────────────────────────────────────────────

test("studentList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getAllStudentsPaged: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/students");

  assert.equal(res.status, 401);
});

test("studentList: an assistant without a facultyId gets the NO_FACULTY_ASSIGNED 400 guard and never reaches the service", async () => {
  let called = false;
  const app = await buildApp({
    getAllStudentsPaged: async () => { called = true; return { ok: true, value: samplePage }; },
  });

  const res = await app.request("/students", {
    headers: { authorization: `Bearer ${assistantToken(null)}` },
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
  assert.equal(called, false);
});

test("studentList: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ getAllStudentsPaged: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/students", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("studentList: an assistant gets a schema-valid page as 200", async () => {
  const app = await buildApp({ getAllStudentsPaged: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/students", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: Array<{ id: number }> };
  assert.equal(body.data[0]?.id, 1);
});

test("studentList: omitted query params default to page=1/limit=20/sortDir=asc with no filters", async () => {
  let received: unknown[] = [];
  const app = await buildApp({
    getAllStudentsPaged: async (...args) => {
      received = args;
      return { ok: true, value: samplePage };
    },
  });

  await app.request("/students", {
    headers: { authorization: `Bearer ${assistantToken(3)}` },
  });

  const [pageQuery, search, smer, enrollmentYear, sortField, sortDir, facultyId] = received;
  assert.deepEqual(pageQuery, { page: 1, limit: 20 });
  assert.equal(search, undefined);
  assert.equal(smer, undefined);
  assert.equal(enrollmentYear, undefined);
  assert.equal(sortField, undefined);
  assert.equal(sortDir, "asc");
  assert.equal(facultyId, 3);
});

test("studentList: smer query param is uppercased before reaching the service", async () => {
  let receivedSmer: string | undefined;
  const app = await buildApp({
    getAllStudentsPaged: async (_q, _s, smer) => {
      receivedSmer = smer;
      return { ok: true, value: samplePage };
    },
  });

  await app.request("/students?smer=it", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(receivedSmer, "IT");
});

test("studentList: page/limit/sortDir query params are coerced and forwarded", async () => {
  let received: unknown[] = [];
  const app = await buildApp({
    getAllStudentsPaged: async (...args) => {
      received = args;
      return { ok: true, value: samplePage };
    },
  });

  await app.request("/students?page=2&limit=10&sortDir=desc&sortField=indexNumber&search=marko&enrollmentYear=2024", {
    headers: { authorization: `Bearer ${assistantToken(3)}` },
  });

  const [pageQuery, search, smer, enrollmentYear, sortField, sortDir, facultyId] = received;
  assert.deepEqual(pageQuery, { page: 2, limit: 10 });
  assert.equal(search, "marko");
  assert.equal(smer, undefined);
  assert.equal(enrollmentYear, 2024);
  assert.equal(sortField, "indexNumber");
  assert.equal(sortDir, "desc");
  assert.equal(facultyId, 3);
});

test("studentList: a limit above 100 is rejected with 400", async () => {
  const app = await buildApp({ getAllStudentsPaged: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/students?limit=101", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("studentList: an invalid response shape (non-numeric id) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getAllStudentsPaged: async () => ({
      ok: true,
      value: { ...samplePage, data: [{ ...samplePublicStudent, id: "x" as never }] },
    }),
  });

  const res = await app.request("/students", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("studentList: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getAllStudentsPaged: async () => Err("boom", 500) });

  const res = await app.request("/students", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

// ── studentPending ────────────────────────────────────────────────────────────

test("studentPending: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getPendingStudents: async () => ({ ok: true, value: [samplePublicStudent] }) });

  const res = await app.request("/students/pending");

  assert.equal(res.status, 401);
});

test("studentPending: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ getPendingStudents: async () => ({ ok: true, value: [samplePublicStudent] }) });

  const res = await app.request("/students/pending", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("studentPending: an assistant with a faculty gets a schema-valid 200", async () => {
  const app = await buildApp({ getPendingStudents: async () => ({ ok: true, value: [samplePublicStudent] }) });

  const res = await app.request("/students/pending", {
    headers: { authorization: `Bearer ${assistantToken(3)}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("studentPending: an assistant without a facultyId gets the NO_FACULTY_ASSIGNED 400 guard", async () => {
  const app = await buildApp({ getPendingStudents: async () => ({ ok: true, value: [samplePublicStudent] }) });

  const res = await app.request("/students/pending", {
    headers: { authorization: `Bearer ${assistantToken(null)}` },
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
});

test("studentPending: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getPendingStudents: async () => ({ ok: true, value: [{ ...samplePublicStudent, id: "x" as never }] }),
  });

  const res = await app.request("/students/pending", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("studentPending: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getPendingStudents: async () => Err("boom", 500) });

  const res = await app.request("/students/pending", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

// ── studentMe ─────────────────────────────────────────────────────────────────

test("studentMe: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getProfile: async () => ({ ok: true, value: samplePublicStudent }) });

  const res = await app.request("/students/me");

  assert.equal(res.status, 401);
});

test("studentMe: a non-student role is rejected with 403", async () => {
  const app = await buildApp({ getProfile: async () => ({ ok: true, value: samplePublicStudent }) });

  const res = await app.request("/students/me", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("studentMe: a student gets a schema-valid profile as 200", async () => {
  let receivedSub: number | undefined;
  const app = await buildApp({
    getProfile: async (sub) => {
      receivedSub = sub;
      return { ok: true, value: samplePublicStudent };
    },
  });

  const res = await app.request("/students/me", {
    headers: { authorization: `Bearer ${studentToken(5)}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 1);
  assert.equal(receivedSub, 5);
});

test("studentMe: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getProfile: async () => ({ ok: true, value: { ...samplePublicStudent, id: "x" as never } }),
  });

  const res = await app.request("/students/me", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 500);
});

test("studentMe: a service error (STUDENT_NOT_FOUND) surfaces with its mapped 404 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getProfile: async () => ErrCode(MessageCode.STUDENT_NOT_FOUND) });

  const res = await app.request("/students/me", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 404);
});

// ── studentUpdate ─────────────────────────────────────────────────────────────

test("studentUpdate: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ updateStudent: async () => ({ ok: true, value: sampleFullStudent }) });

  const res = await app.request("/students/1", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ firstName: "Petar" }),
  });

  assert.equal(res.status, 401);
});

test("studentUpdate: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ updateStudent: async () => ({ ok: true, value: sampleFullStudent }) });

  const res = await app.request("/students/1", {
    method: "PUT",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ firstName: "Petar" }),
  });

  assert.equal(res.status, 403);
});

test("studentUpdate: an assistant gets a schema-valid 200 with authentication secrets stripped", async () => {
  let receivedId: number | undefined;
  let receivedBody: unknown;
  const app = await buildApp({
    updateStudent: async (id, body) => {
      receivedId = id;
      receivedBody = body;
      return { ok: true, value: sampleFullStudent };
    },
  });

  const res = await app.request("/students/1", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ firstName: "Petar" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal(body.id, 1);
  // The service hands back the full DB row (incl. passwordHash/totpSecret/totpRecoveryCodes);
  // the response must never serialize any of them, top-level or nested.
  const serialized = JSON.stringify(body);
  assert.equal("passwordHash" in body, false);
  assert.equal("totpSecret" in body, false);
  assert.equal("totpRecoveryCodes" in body, false);
  assert.equal(serialized.includes("hashed"), false);
  assert.equal(serialized.includes("totp-secret-value"), false);
  assert.equal(serialized.includes("recovery-codes-value"), false);
  assert.equal(receivedId, 1);
  assert.deepEqual(receivedBody, { firstName: "Petar" });
});

test("studentUpdate: a non-numeric id param is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ updateStudent: async () => ({ ok: true, value: sampleFullStudent }) });

  const res = await app.request("/students/not-a-number", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ firstName: "Petar" }),
  });

  assert.equal(res.status, 400);
});

test("studentUpdate: an empty body is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ updateStudent: async () => ({ ok: true, value: sampleFullStudent }) });

  const res = await app.request("/students/1", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 400);
});

test("studentUpdate: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    updateStudent: async () => ({ ok: true, value: { ...sampleFullStudent, id: "x" as never } }),
  });

  const res = await app.request("/students/1", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ firstName: "Petar" }),
  });

  assert.equal(res.status, 500);
});

test("studentUpdate: a service error (STUDENT_NOT_FOUND) surfaces with its mapped 404 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ updateStudent: async () => ErrCode(MessageCode.STUDENT_NOT_FOUND) });

  const res = await app.request("/students/1", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ firstName: "Petar" }),
  });

  assert.equal(res.status, 404);
});

// ── studentDelete ────────────────────────────────────────────────────────────

test("studentDelete: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ deleteStudent: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/students/1", { method: "DELETE" });

  assert.equal(res.status, 401);
});

test("studentDelete: a student role is rejected with 403", async () => {
  const app = await buildApp({ deleteStudent: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/students/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("studentDelete: an assistant without a facultyId gets the NO_FACULTY_ASSIGNED 400 guard", async () => {
  const app = await buildApp({ deleteStudent: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/students/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken(null)}` },
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
});

test("studentDelete: an assistant deleting a pending student gets { ok: true } as 200", async () => {
  let receivedId: number | undefined;
  let receivedFacultyId: number | undefined;
  const app = await buildApp({
    deleteStudent: async (id, facultyId) => {
      receivedId = id;
      receivedFacultyId = facultyId;
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/students/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(receivedId, 1);
  assert.equal(receivedFacultyId, 3);
});

test("studentDelete: a faculty_manager deleting a pending student gets { ok: true } as 200", async () => {
  const app = await buildApp({ deleteStudent: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/students/1", {
    method: "DELETE",
    headers: {
      authorization: `Bearer ${signToken({ sub: 9, email: "fm@example.com", role: "faculty_manager", facultyId: 4 })}`,
    },
  });

  assert.equal(res.status, 200);
});

test("studentDelete: a non-numeric id param is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ deleteStudent: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/students/not-a-number", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("studentDelete: an already-approved student surfaces as 409 STUDENT_NOT_PENDING", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ deleteStudent: async () => ErrCode(MessageCode.STUDENT_NOT_PENDING) });

  const res = await app.request("/students/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 409);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "STUDENT_NOT_PENDING");
});

test("studentDelete: a student with related records surfaces as 409 STUDENT_STILL_REFERENCED", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ deleteStudent: async () => ErrCode(MessageCode.STUDENT_STILL_REFERENCED) });

  const res = await app.request("/students/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 409);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "STUDENT_STILL_REFERENCED");
});

test("studentDelete: a service error (STUDENT_NOT_FOUND) surfaces with its mapped 404 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ deleteStudent: async () => ErrCode(MessageCode.STUDENT_NOT_FOUND) });

  const res = await app.request("/students/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
});

// ── manifest ──────────────────────────────────────────────────────────────────

test("studentContractManifest: only studentList is Android-targeted, the other 5 routes are typescript-only", async () => {
  const { studentContractManifest } = await import("../src/presentation/contracts/student/studentContracts");

  assert.equal(studentContractManifest.routes.length, 6);
  for (const route of studentContractManifest.routes) {
    const expected = route.operationId === "studentList" ? ["typescript", "android"] : ["typescript"];
    assert.deepEqual(route.clientTargets, expected);
  }
});
