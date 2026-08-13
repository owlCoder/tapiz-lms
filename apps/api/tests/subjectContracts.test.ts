import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { ISubjectService } from "../src/Domain/services/subject/ISubjectService";
import type { ISubjectTemplateService } from "../src/Domain/services/subject/ISubjectTemplateService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(subjectService: Partial<ISubjectService>, subjectTemplateService: Partial<ISubjectTemplateService> = {}) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createSubjectRouter } = await import("../src/presentation/routes/subject/subjectRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/subjects", createSubjectRouter(subjectService as ISubjectService, subjectTemplateService as ISubjectTemplateService));
  return app;
}

const assistantToken = (sub = 7) => signToken({ sub, email: "assistant@example.com", role: "assistant", plan: "starter" });
const studentToken = (sub = 5) => signToken({ sub, email: "student@example.com", role: "student", plan: "starter" });
const facultyManagerToken = (sub = 9) => signToken({ sub, email: "fm@example.com", role: "faculty_manager", plan: "starter" });

const sampleSubject = {
  id: 1,
  name: "OS",
  code: "OS101",
  academicYear: "2025/2026",
  sortOrder: 0,
  absenceThreshold: 30,
  sessionTypeLimits: {},
  weeklyHours: {},
  studyProgramId: null,
  minAttendancePct: null,
  qrRotateIntervalSec: null,
  isActive: true,
  allowSelfEnrollment: false,
  smer: "PR",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const sampleSubjectWithAssistant = {
  ...sampleSubject,
  assistant: { id: 7, firstName: "Ana", lastName: "Anić", email: "ana@example.com", isActive: true },
};

const samplePage = { data: [{ id: 1, smer: "IT", indexNumber: 1, enrollmentYear: 2024, lastName: "P", firstName: "M" }], total: 1, page: 1, limit: 10, totalPages: 1 };

const sampleStudentEnrollment = {
  id: 1,
  enrolledAt: "2026-01-01T00:00:00.000Z",
  student: { id: 5, smer: "IT", indexNumber: 1, enrollmentYear: 2024, lastName: "P", firstName: "M", grupa: null },
};

const sampleAssistantDto = { id: 7, firstName: "Ana", lastName: "Anić", email: "ana@example.com", isOwner: true };

// ── subjectGetAll ────────────────────────────────────────────────────────────

test("subjectGetAll: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: [sampleSubjectWithAssistant] }) });

  const res = await app.request("/subjects");

  assert.equal(res.status, 401);
});

test("subjectGetAll: a faculty_manager (no authorize on legacy route) gets a schema-valid 200", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: [sampleSubjectWithAssistant] }) });

  const res = await app.request("/subjects", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number; assistant?: { email: string } }>;
  assert.equal(body[0]?.assistant?.email, "ana@example.com");
});

test("subjectGetAll: a student also gets a schema-valid 200 (any authenticated role)", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: [sampleSubject] }) });

  const res = await app.request("/subjects", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
});

/**
 * Enrollment codes are join credentials, and this route is open to every authenticated role.
 *
 * Listing them to students was one half of a cross-tenant hole: a student could read every
 * subject's code here and then present another faculty's code to `enroll-by-code`.
 */
test("subjectGetAll: a student never receives enrollment codes", async () => {
  const withCode = { ...sampleSubject, enrollCode: "ABC2345" };
  const app = await buildApp({ getAll: async () => ({ ok: true, value: [withCode] }) });

  const res = await app.request("/subjects", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });
  const body = await res.json() as { enrollCode?: string }[];

  assert.equal(res.status, 200);
  assert.equal(body[0].enrollCode, undefined);
  assert.ok(!JSON.stringify(body).includes("ABC2345"), "the code must not appear anywhere in the body");
});

/**
 * This listing is global and unfiltered, so owning the subject — not merely holding a role that
 * teaches — is what earns the code. An assistant who receives another faculty's code can hand it
 * to a student of that faculty, who then passes the faculty match in `enrollByCode`.
 */
test("subjectGetAll: an assistant receives the code only for their own subjects", async () => {
  const own = { ...sampleSubject, id: 1, assistant_id: 7, enrollCode: "OWN2345" };
  const other = { ...sampleSubject, id: 2, assistant_id: 99, enrollCode: "OTH2345" };
  const app = await buildApp({ getAll: async () => ({ ok: true, value: [own, other] }) });

  const res = await app.request("/subjects", {
    headers: { authorization: `Bearer ${assistantToken(7)}` },
  });
  const body = await res.json() as { id: number; enrollCode?: string }[];

  assert.equal(res.status, 200);
  assert.equal(body.find((s) => s.id === 1)?.enrollCode, "OWN2345");
  assert.equal(body.find((s) => s.id === 2)?.enrollCode, undefined);
  assert.ok(!JSON.stringify(body).includes("OTH2345"), "another assistant's code must not appear");
});

/** A faculty manager administers an institution, not a subject, and is not given codes here. */
test("subjectGetAll: a faculty manager receives no enrollment codes", async () => {
  const withCode = { ...sampleSubject, enrollCode: "ABC2345" };
  const app = await buildApp({ getAll: async () => ({ ok: true, value: [withCode] }) });

  const res = await app.request("/subjects", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.ok(!JSON.stringify(await res.json()).includes("ABC2345"));
});

/** A super admin administers the whole installation and legitimately sees every code. */
test("subjectGetAll: a super admin still receives enrollment codes", async () => {
  const withCode = { ...sampleSubject, assistant_id: 99, enrollCode: "ABC2345" };
  const app = await buildApp({ getAll: async () => ({ ok: true, value: [withCode] }) });

  const res = await app.request("/subjects", {
    headers: { authorization: `Bearer ${signToken({ sub: 1, email: "sa@example.com", role: "super_admin", plan: "starter" })}` },
  });
  const body = await res.json() as { enrollCode?: string }[];

  assert.equal(body[0].enrollCode, "ABC2345");
});

test("subjectGetAll: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getAll: async () => ({ ok: true, value: [{ ...sampleSubject, id: "x" as never }] }),
  });

  const res = await app.request("/subjects", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 500);
});

test("subjectGetAll: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getAll: async () => Err("boom", 500) });

  const res = await app.request("/subjects", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 500);
});

// ── subjectGetAvailableStudents ──────────────────────────────────────────────

test("subjectGetAvailableStudents: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ getAvailableStudents: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/subjects/1/available-students", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("subjectGetAvailableStudents: query params/filters are forwarded as-is to the service", async () => {
  let received: unknown[] = [];
  const app = await buildApp({
    getAvailableStudents: async (...args) => {
      received = args;
      return { ok: true, value: samplePage };
    },
  });

  const res = await app.request("/subjects/1/available-students?page=2&limit=5&smer=IT&enrollmentYear=2024&search=marko", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const [assistantId, subjectId, pageQuery, filters] = received;
  assert.equal(assistantId, 7, "the caller's id from the token leads, for the access check");
  assert.equal(subjectId, 1);
  assert.deepEqual(pageQuery, { page: 2, limit: 5 });
  assert.deepEqual(filters, { smer: "IT", enrollmentYear: 2024, search: "marko" });
});

test("subjectGetAvailableStudents: omitted query params default to page=1/limit=10", async () => {
  let received: unknown[] = [];
  const app = await buildApp({
    getAvailableStudents: async (...args) => {
      received = args;
      return { ok: true, value: samplePage };
    },
  });

  await app.request("/subjects/1/available-students", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  const [, , pageQuery] = received;
  assert.deepEqual(pageQuery, { page: 1, limit: 10 });
});

test("subjectGetAvailableStudents: a limit above 100 is rejected with 400", async () => {
  const app = await buildApp({ getAvailableStudents: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/subjects/1/available-students?limit=101", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

// ── subjectGetMy ──────────────────────────────────────────────────────────────

test("subjectGetMy: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ getMySubjects: async () => ({ ok: true, value: [sampleSubject] }) });

  const res = await app.request("/subjects/my", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("subjectGetMy: an assistant gets a schema-valid 200 with the caller's sub forwarded", async () => {
  let receivedSub: number | undefined;
  const app = await buildApp({
    getMySubjects: async (sub) => {
      receivedSub = sub;
      return { ok: true, value: [sampleSubject] };
    },
  });

  const res = await app.request("/subjects/my", {
    headers: { authorization: `Bearer ${assistantToken(7)}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedSub, 7);
});

// ── subjectGetMyInactive ──────────────────────────────────────────────────────

test("subjectGetMyInactive: an assistant gets a schema-valid 200", async () => {
  const app = await buildApp({ getInactiveSubjects: async () => ({ ok: true, value: [sampleSubject] }) });

  const res = await app.request("/subjects/my/inactive", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
});

// ── subjectGetEnrolled ────────────────────────────────────────────────────────

test("subjectGetEnrolled: a faculty_manager role is rejected with 403 (student/assistant only)", async () => {
  const app = await buildApp({ getStudentSubjects: async () => ({ ok: true, value: [sampleSubject] }) });

  const res = await app.request("/subjects/enrolled", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 403);
});

test("subjectGetEnrolled: a student gets a schema-valid 200", async () => {
  const app = await buildApp({ getStudentSubjects: async () => ({ ok: true, value: [sampleSubject] }) });

  const res = await app.request("/subjects/enrolled", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
});

test("subjectGetEnrolled: an assistant also gets a schema-valid 200", async () => {
  const app = await buildApp({ getStudentSubjects: async () => ({ ok: true, value: [sampleSubject] }) });

  const res = await app.request("/subjects/enrolled", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
});

// ── subjectGetBrowsable ───────────────────────────────────────────────────────

test("subjectGetBrowsable: an assistant role is rejected with 403 (student only)", async () => {
  const app = await buildApp({ getBrowsableSubjects: async () => ({ ok: true, value: [sampleSubject] }) });

  const res = await app.request("/subjects/browsable", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("subjectGetBrowsable: a student gets a schema-valid 200", async () => {
  const app = await buildApp({ getBrowsableSubjects: async () => ({ ok: true, value: [sampleSubject] }) });

  const res = await app.request("/subjects/browsable", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
});

// ── subjectSelfEnroll / subjectSelfUnenroll ──────────────────────────────────

test("subjectSelfEnroll: a student gets the legacy Serbian message as 200", async () => {
  let received: { studentId: number; subjectId: number } | undefined;
  const app = await buildApp({
    selfEnrollStudent: async (studentId, subjectId) => {
      received = { studentId, subjectId };
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/subjects/3/self-enroll", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken(5)}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Uspešno ste se upisali na predmet");
  assert.deepEqual(received, { studentId: 5, subjectId: 3 });
});

test("subjectSelfEnroll: an assistant role is rejected with 403", async () => {
  const app = await buildApp({ selfEnrollStudent: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/subjects/3/self-enroll", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("subjectSelfEnroll: a service error (SUBJECT_NOT_ACTIVE) surfaces with its mapped 400 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ selfEnrollStudent: async () => ErrCode(MessageCode.SUBJECT_NOT_ACTIVE) });

  const res = await app.request("/subjects/3/self-enroll", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 400);
});

test("subjectSelfUnenroll: a student gets the legacy Serbian message as 200", async () => {
  const app = await buildApp({ selfUnenrollStudent: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/subjects/3/self-enroll", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Uspešno ste se odjavili sa predmeta");
});

// ── subjectCreate ─────────────────────────────────────────────────────────────

test("subjectCreate: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ create: async () => ({ ok: true, value: sampleSubject }) });

  const res = await app.request("/subjects", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "OS", code: "OS101" }),
  });

  assert.equal(res.status, 403);
});

test("subjectCreate: an assistant gets a schema-valid 201 with the caller's sub/plan forwarded", async () => {
  let received: { sub: number; dto: unknown; plan: unknown } | undefined;
  const app = await buildApp({
    create: async (sub, dto, plan) => {
      received = { sub, dto, plan };
      return { ok: true, value: sampleSubject };
    },
  });

  const res = await app.request("/subjects", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken(7)}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "OS", code: "OS101" }),
  });

  assert.equal(res.status, 201);
  assert.equal(received?.sub, 7);
  assert.equal(received?.plan, "starter");
});

test("subjectCreate: a missing required field is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ create: async () => ({ ok: true, value: sampleSubject }) });

  const res = await app.request("/subjects", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "OS" }),
  });

  assert.equal(res.status, 400);
});

test("subjectCreate: a service error (SUBJECT_ALREADY_EXISTS) surfaces with its mapped 409 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ create: async () => ErrCode(MessageCode.SUBJECT_ALREADY_EXISTS) });

  const res = await app.request("/subjects", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "OS", code: "OS101" }),
  });

  assert.equal(res.status, 409);
});

// ── subjectReorder ────────────────────────────────────────────────────────────

test("subjectReorder: an assistant gets the legacy Serbian message as 200", async () => {
  let receivedIds: number[] | undefined;
  const app = await buildApp({
    reorder: async (_sub, ids) => {
      receivedIds = ids;
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/subjects/reorder", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ orderedIds: [3, 1, 2] }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Redosled predmeta sačuvan");
  assert.deepEqual(receivedIds, [3, 1, 2]);
});

test("subjectReorder: an empty orderedIds array is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ reorder: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/subjects/reorder", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ orderedIds: [] }),
  });

  assert.equal(res.status, 400);
});

// ── subjectActivate ───────────────────────────────────────────────────────────

test("subjectActivate: an assistant gets the legacy Serbian message as 200", async () => {
  const app = await buildApp({ activate: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/subjects/1/activate", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Predmet aktiviran");
});

test("subjectActivate: a service error (PLAN_SUBJECTS_LIMIT_REACHED) surfaces with its mapped 403 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ activate: async () => ErrCode(MessageCode.PLAN_SUBJECTS_LIMIT_REACHED, { count: 5 }) });

  const res = await app.request("/subjects/1/activate", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

// ── subjectUpdate ─────────────────────────────────────────────────────────────

test("subjectUpdate: an assistant gets a schema-valid 200", async () => {
  let received: { id: number; dto: unknown } | undefined;
  const app = await buildApp({
    update: async (_sub, id, dto) => {
      received = { id, dto };
      return { ok: true, value: { ...sampleSubject, name: "OS2" } };
    },
  });

  const res = await app.request("/subjects/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "OS2" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { name: string };
  assert.equal(body.name, "OS2");
  assert.equal(received?.id, 1);
});

test("subjectUpdate: a valid qrRotateIntervalSec reaches the service and returns a schema-valid 200", async () => {
  let received: unknown;
  const app = await buildApp({
    update: async (_sub, _id, dto) => {
      received = dto;
      return { ok: true, value: { ...sampleSubject, qrRotateIntervalSec: 45 } };
    },
  });

  const res = await app.request("/subjects/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ qrRotateIntervalSec: 45 }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { qrRotateIntervalSec: number };
  assert.equal(body.qrRotateIntervalSec, 45);
  assert.deepEqual(received, { qrRotateIntervalSec: 45 });
});

test("subjectUpdate: qrRotateIntervalSec null clears the override and stays schema-valid", async () => {
  let received: unknown;
  const app = await buildApp({
    update: async (_sub, _id, dto) => {
      received = dto;
      return { ok: true, value: { ...sampleSubject, qrRotateIntervalSec: null } };
    },
  });

  const res = await app.request("/subjects/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ qrRotateIntervalSec: null }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { qrRotateIntervalSec: null });
});

test("subjectUpdate: an out-of-bounds qrRotateIntervalSec is rejected with 400 before reaching the service", async () => {
  let called = false;
  const app = await buildApp({
    update: async () => {
      called = true;
      return { ok: true, value: sampleSubject };
    },
  });

  // 5s would let the code roll while a camera is still focusing; the edge must stop it.
  const res = await app.request("/subjects/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ qrRotateIntervalSec: 5 }),
  });

  assert.equal(res.status, 400);
  assert.equal(called, false);
});

test("subjectUpdate: a non-numeric id param is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ update: async () => ({ ok: true, value: sampleSubject }) });

  const res = await app.request("/subjects/not-a-number", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "OS2" }),
  });

  assert.equal(res.status, 400);
});

// ── subjectDeactivate ─────────────────────────────────────────────────────────

test("subjectDeactivate: an assistant gets the legacy Serbian message as 200", async () => {
  const app = await buildApp({ deactivate: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/subjects/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Predmet deaktiviran");
});

test("subjectDeactivate: a service error (SUBJECT_NOT_FOUND) surfaces with its mapped 404 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ deactivate: async () => ErrCode(MessageCode.SUBJECT_NOT_FOUND) });

  const res = await app.request("/subjects/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
});

// ── subjectGetStudents ────────────────────────────────────────────────────────

test("subjectGetStudents: an assistant gets a schema-valid 200", async () => {
  const app = await buildApp({ getSubjectStudents: async () => ({ ok: true, value: [sampleStudentEnrollment] }) });

  const res = await app.request("/subjects/1/students", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ student: { firstName: string } }>;
  assert.equal(body[0]?.student.firstName, "M");
});

/**
 * The roster reads take the caller's id from the token so the service can check that they teach
 * the subject. Previously they passed only `subjectId`, so any assistant's token plus another
 * faculty's subject id returned that subject's students.
 *
 * These assert the identity actually reaches the service: without it the service's access check
 * has nothing to compare and the fix is bypassed.
 */
test("roster reads pass the caller's id from the token, not the request", async () => {
  const cases: {
    name: string;
    path: string;
    build: (capture: (id: number) => void) => Partial<ISubjectService>;
  }[] = [
    {
      name: "subjectGetStudents",
      path: "/subjects/1/students",
      build: (capture) => ({
        getSubjectStudents: async (assistantId) => {
          capture(assistantId);
          return { ok: true, value: [] };
        },
      }),
    },
    {
      name: "subjectGetStudentsPaged",
      path: "/subjects/1/students/paged?page=1&limit=10",
      build: (capture) => ({
        getSubjectStudentsPaged: async (assistantId) => {
          capture(assistantId);
          return { ok: true, value: { data: [], total: 0, page: 1, limit: 10, totalPages: 0 } };
        },
      }),
    },
    {
      name: "subjectGetAvailableStudents",
      path: "/subjects/1/available-students?page=1&limit=10",
      build: (capture) => ({
        getAvailableStudents: async (assistantId) => {
          capture(assistantId);
          return { ok: true, value: { data: [], total: 0, page: 1, limit: 10, totalPages: 0 } };
        },
      }),
    },
  ];

  for (const { name, path, build } of cases) {
    let received: number | undefined;
    const app = await buildApp(build((id) => { received = id; }));

    const res = await app.request(path, {
      headers: { authorization: `Bearer ${assistantToken(42)}` },
    });

    assert.equal(res.status, 200, `${name} should succeed`);
    assert.equal(received, 42, `${name} must receive the token's subject id`);
  }
});

/** A refused access check must surface as an error, not as an empty-but-successful roster. */
test("roster reads surface a denied access check instead of returning data", async () => {
  const app = await buildApp({
    getSubjectStudents: async () => ({
      ok: false,
      error: "No access to this subject",
      statusCode: 403,
    }),
  });

  const res = await app.request("/subjects/1/students", {
    headers: { authorization: `Bearer ${assistantToken(42)}` },
  });

  assert.equal(res.status, 403);
});

// ── subjectEnrollStudent ──────────────────────────────────────────────────────

test("subjectEnrollStudent: a numeric-string studentId in the body is coerced before reaching the service (legacy quirk preserved)", async () => {
  let receivedStudentId: number | undefined;
  const app = await buildApp({
    enrollStudent: async (_sub, _subjectId, studentId) => {
      receivedStudentId = studentId;
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/subjects/1/enroll", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ studentId: "42" }),
  });

  assert.equal(res.status, 200);
  assert.equal(receivedStudentId, 42);
});

test("subjectEnrollStudent: a service error (STUDENT_ALREADY_ENROLLED) surfaces with its mapped 409 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ enrollStudent: async () => ErrCode(MessageCode.STUDENT_ALREADY_ENROLLED) });

  const res = await app.request("/subjects/1/enroll", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ studentId: 42 }),
  });

  assert.equal(res.status, 409);
});

// ── subjectEnrollStudentsBulk ─────────────────────────────────────────────────

test("subjectEnrollStudentsBulk: studentIds (numbers or numeric strings) are coerced and the SuccessCode envelope is returned with counts", async () => {
  let receivedIds: number[] | undefined;
  const app = await buildApp({
    enrollStudentsBulk: async (_sub, _subjectId, ids) => {
      receivedIds = ids;
      return { ok: true, value: { enrolled: [1, 2], duplicates: [3] } };
    },
  });

  const res = await app.request("/subjects/1/enroll-bulk", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ studentIds: [1, "2", 3] }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { code: string; enrolled: number; duplicates: number };
  assert.equal(body.code, "STUDENTS_BULK_ENROLLED");
  assert.equal(body.enrolled, 2);
  assert.equal(body.duplicates, 1);
  assert.deepEqual(receivedIds, [1, 2, 3]);
});

test("subjectEnrollStudentsBulk: an empty studentIds array is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ enrollStudentsBulk: async () => ({ ok: true, value: { enrolled: [], duplicates: [] } }) });

  const res = await app.request("/subjects/1/enroll-bulk", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ studentIds: [] }),
  });

  assert.equal(res.status, 400);
});

// ── subjectUnenrollStudent ────────────────────────────────────────────────────

test("subjectUnenrollStudent: an assistant gets the legacy Serbian message as 200", async () => {
  let received: { subjectId: number; studentId: number } | undefined;
  const app = await buildApp({
    unenrollStudent: async (_sub, subjectId, studentId) => {
      received = { subjectId, studentId };
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/subjects/1/enroll/42", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Student otpisan sa predmeta");
  assert.deepEqual(received, { subjectId: 1, studentId: 42 });
});

// ── subjectGetAssistants ──────────────────────────────────────────────────────

test("subjectGetAssistants: an assistant gets a schema-valid 200", async () => {
  const app = await buildApp({ getSubjectAssistants: async () => ({ ok: true, value: [sampleAssistantDto] }) });

  const res = await app.request("/subjects/1/assistants", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ isOwner: boolean }>;
  assert.equal(body[0]?.isOwner, true);
});

// ── subjectAddAssistant ───────────────────────────────────────────────────────

test("subjectAddAssistant: a numeric-string assistantId in the body is coerced before reaching the service (legacy quirk preserved)", async () => {
  let receivedAssistantId: number | undefined;
  const app = await buildApp({
    addAssistant: async (_ownerId, _subjectId, assistantId) => {
      receivedAssistantId = assistantId;
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/subjects/1/assistants", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assistantId: "99" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Asistent dodat na predmet");
  assert.equal(receivedAssistantId, 99);
});

test("subjectAddAssistant: a service error (ONLY_OWNER_CAN_ADD_ASSISTANTS) surfaces with its mapped 403 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ addAssistant: async () => ErrCode(MessageCode.ONLY_OWNER_CAN_ADD_ASSISTANTS) });

  const res = await app.request("/subjects/1/assistants", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assistantId: 99 }),
  });

  assert.equal(res.status, 403);
});

// ── subjectRemoveAssistant ────────────────────────────────────────────────────

test("subjectRemoveAssistant: an assistant gets the legacy Serbian message as 200", async () => {
  const app = await buildApp({ removeAssistant: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/subjects/1/assistants/99", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Asistent uklonjen sa predmeta");
});

test("subjectRemoveAssistant: a service error (CANNOT_REMOVE_SELF_AS_OWNER) surfaces with its mapped 403 status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ removeAssistant: async () => ErrCode(MessageCode.CANNOT_REMOVE_SELF_AS_OWNER) });

  const res = await app.request("/subjects/1/assistants/99", {
    method: "DELETE",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

// ── manifest ──────────────────────────────────────────────────────────────────

test("subjectTemplatePreview: an assistant receives a schema-valid, source-authorized preview", async () => {
  let received: unknown[] = [];
  const app = await buildApp({}, {
    preview: async (...args) => {
      received = args;
      return { ok: true, value: {
        syllabusWeeks: 12, scoreSheets: 1, scoreColumns: 8, quizzes: 2, forms: 1,
        materials: 4, postTemplates: 3, assistants: 1, deadlineShiftDays: 365,
      } };
    },
  });
  const res = await app.request("/subjects/from-template/8/preview?academicYear=2026/2027", {
    headers: { authorization: `Bearer ${assistantToken(42)}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(received, [42, 8, "2026/2027"]);
  assert.equal((await res.json() as { quizzes: number }).quizzes, 2);
});

test("subjectTemplatePreview: student and malformed academic year are rejected before the service", async () => {
  let called = false;
  const service: Partial<ISubjectTemplateService> = { preview: async () => { called = true; return { ok: true, value: {} as never }; } };
  const app = await buildApp({}, service);
  const student = await app.request("/subjects/from-template/8/preview?academicYear=2026/2027", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });
  const malformed = await app.request("/subjects/from-template/8/preview?academicYear=2026/2028", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(student.status, 403);
  assert.equal(malformed.status, 400);
  assert.equal(called, false);
});

test("subjectContractManifest: has exactly 26 routes", async () => {
  const { subjectContractManifest } = await import("../src/presentation/contracts/subject/subjectContracts");

  assert.equal(subjectContractManifest.routes.length, 26);
});

test("subjectContractManifest: Android-consumed routes (verified against apps/android Retrofit interfaces) include the android clientTarget", async () => {
  const { subjectContractManifest } = await import("../src/presentation/contracts/subject/subjectContracts");

  const androidOperationIds = [
    "subjectGetAvailableStudents", "subjectGetMy", "subjectGetMyInactive", "subjectGetEnrolled",
    "subjectGetBrowsable", "subjectSelfEnroll", "subjectActivate", "subjectUpdate", "subjectDeactivate",
    "subjectGetStudents", "subjectEnrollStudent", "subjectEnrollStudentsBulk", "subjectUnenrollStudent",
  ];
  for (const id of androidOperationIds) {
    const route = subjectContractManifest.routes.find((r) => r.operationId === id);
    assert.ok(route, `missing route ${id}`);
    assert.ok(route!.clientTargets.includes("android"), `${id} should include android clientTarget`);
  }
});

test("subjectContractManifest: routes with no Android consumer stay typescript-only", async () => {
  const { subjectContractManifest } = await import("../src/presentation/contracts/subject/subjectContracts");

  const typescriptOnlyIds = [
    "subjectGetAll", "subjectSelfUnenroll", "subjectCreate", "subjectReorder",
    "subjectGetAssistants", "subjectAddAssistant", "subjectRemoveAssistant", "subjectTemplatePreview",
  ];
  for (const id of typescriptOnlyIds) {
    const route = subjectContractManifest.routes.find((r) => r.operationId === id);
    assert.ok(route, `missing route ${id}`);
    assert.deepEqual(route!.clientTargets, ["typescript"]);
  }
});
