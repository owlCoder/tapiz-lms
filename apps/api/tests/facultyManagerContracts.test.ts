import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IFacultyManagerService } from "../src/Domain/services/facultyManager/IFacultyManagerService";
import type { IAuditService } from "../src/Domain/services/audit/IAuditService";
import type { IFacultyAnalyticsService } from "../src/Domain/services/analytics/IFacultyAnalyticsService";
import type { IStudentApprovalService } from "../src/Domain/services/student/IStudentApprovalService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(
  fmService: Partial<IFacultyManagerService>,
  auditService?: Partial<IAuditService>,
  facultyAnalyticsService?: Partial<IFacultyAnalyticsService>,
  studentApprovalService?: Partial<IStudentApprovalService>,
) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createFacultyManagerRouter } = await import("../src/presentation/routes/faculty-manager/facultyManagerRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route(
    "/faculty-manager",
    createFacultyManagerRouter(
      fmService as IFacultyManagerService,
      auditService as IAuditService | undefined,
      facultyAnalyticsService as IFacultyAnalyticsService | undefined,
      studentApprovalService as IStudentApprovalService | undefined,
    ),
  );
  return app;
}

const fmToken = (facultyId: number | null = 3, sub = 1) => signToken({ sub, email: "fm@example.com", role: "faculty_manager", facultyId });
const studentToken = (sub = 5) => signToken({ sub, email: "student@example.com", role: "student", facultyId: 3 });

const sampleFacultyManager = {
  id: 1,
  facultyId: 3,
  email: "fm@example.com",
  passwordHash: "hash",
  firstName: "Ana",
  lastName: "Anić",
  twoFactorEnabled: false,
  twoFactorMethod: null,
  totpSecret: "manager-totp-secret",
  totpRecoveryCodes: "manager-recovery-codes",
  lastLoginAt: null,
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

const sampleDepartment = {
  id: 10,
  facultyId: 3,
  name: "Department of CS",
  shortName: "CS",
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

const sampleChair = {
  id: 20,
  departmentId: 10,
  name: "Chair of Algorithms",
  shortName: "ALG",
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

const sampleAssistantListItem = {
  id: 30,
  firstName: "Marko",
  lastName: "Markovic",
  email: "marko@example.com",
  isActive: true,
  departmentId: 10,
  chairId: 20,
};

const sampleAssistant = {
  id: 30,
  email: "marko@example.com",
  passwordHash: "hash",
  firstName: "Marko",
  lastName: "Markovic",
  isActive: true,
  lastLoginAt: null,
  twoFactorEnabled: false,
  twoFactorMethod: "none",
  totpSecret: "assistant-totp-secret",
  totpRecoveryCodes: "assistant-recovery-codes",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  universityId: null,
  facultyId: 3,
  departmentId: 10,
  chairId: 20,
};

const sampleStudent = {
  id: 40,
  smer: "RI",
  indexNumber: 1234,
  enrollmentYear: 2024,
  lastName: "Petrovic",
  firstName: "Petar",
  email: "petar@example.com",
  passwordHash: "hash",
  grupa: 1,
  isActive: true,
  isApproved: true,
  twoFactorEnabled: false,
  twoFactorMethod: "none",
  totpSecret: "student-totp-secret",
  totpRecoveryCodes: "student-recovery-codes",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  universityId: null,
  facultyId: 3,
  allowDuplicateIndex: false,
};

const sampleStudyProgram = {
  id: 50,
  facultyId: 3,
  name: "Software Engineering",
  shortName: "SE",
  fullName: "Software Engineering BSc",
  englishName: "Software Engineering",
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

const sampleKpi = {
  subjectActivity: [],
  atRiskStudents: [],
  totalActiveAssistants: 5,
  totalActiveStudents: 50,
};

// ── Profile ───────────────────────────────────────────────────────────────────

test("fmGetProfile: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getProfile: async () => ({ ok: true, value: sampleFacultyManager }) });
  const res = await app.request("/faculty-manager/me");
  assert.equal(res.status, 401);
});

test("fmGetProfile: a non-faculty_manager role is rejected with 403", async () => {
  const app = await buildApp({ getProfile: async () => ({ ok: true, value: sampleFacultyManager }) });
  const res = await app.request("/faculty-manager/me", { headers: { authorization: `Bearer ${studentToken()}` } });
  assert.equal(res.status, 403);
});

test("fmGetProfile: a faculty_manager gets the profile with secrets stripped as 200", async () => {
  const app = await buildApp({ getProfile: async () => ({ ok: true, value: sampleFacultyManager }) });
  const res = await app.request("/faculty-manager/me", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal(body.email, "fm@example.com");
  assert.equal("passwordHash" in body, false);
  assert.equal("totpSecret" in body, false);
  assert.equal("totpRecoveryCodes" in body, false);
  const serialized = JSON.stringify(body);
  assert.equal(serialized.includes("manager-totp-secret"), false);
  assert.equal(serialized.includes("manager-recovery-codes"), false);
});

test("fmGetProfile: a missing manager record surfaces as 404 USER_NOT_FOUND", async () => {
  const app = await buildApp({ getProfile: async () => ({ ok: true, value: null }) });
  const res = await app.request("/faculty-manager/me", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 404);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "USER_NOT_FOUND");
});

// ── Analytics ─────────────────────────────────────────────────────────────────

test("fmGetAnalyticsKpi: without facultyAnalyticsService wired, the route 404s (not registered)", async () => {
  const app = await buildApp({});
  const res = await app.request("/faculty-manager/analytics/kpi", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 404);
});

test("fmGetAnalyticsKpi: without a bearer token is rejected with 401 even when wired", async () => {
  const app = await buildApp({}, undefined, { getKpi: async () => ({ ok: true, value: sampleKpi }) });
  const res = await app.request("/faculty-manager/analytics/kpi");
  assert.equal(res.status, 401);
});

test("fmGetAnalyticsKpi: missing facultyId is rejected with 400 NO_FACULTY_ASSIGNED", async () => {
  const app = await buildApp({}, undefined, { getKpi: async () => ({ ok: true, value: sampleKpi }) });
  const res = await app.request("/faculty-manager/analytics/kpi", { headers: { authorization: `Bearer ${fmToken(null)}` } });
  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
});

test("fmGetAnalyticsKpi: a faculty_manager with a facultyId gets a schema-valid 200", async () => {
  const app = await buildApp({}, undefined, { getKpi: async () => ({ ok: true, value: sampleKpi }) });
  const res = await app.request("/faculty-manager/analytics/kpi", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { totalActiveAssistants: number };
  assert.equal(body.totalActiveAssistants, 5);
});

// ── Departments ───────────────────────────────────────────────────────────────

test("fmGetDepartments: missing facultyId is rejected with 400 NO_FACULTY_ASSIGNED", async () => {
  const app = await buildApp({ getDepartments: async () => ({ ok: true, value: [sampleDepartment] }) });
  const res = await app.request("/faculty-manager/departments", { headers: { authorization: `Bearer ${fmToken(null)}` } });
  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
});

test("fmGetDepartments: a faculty_manager gets a schema-valid 200", async () => {
  const app = await buildApp({ getDepartments: async () => ({ ok: true, value: [sampleDepartment] }) });
  const res = await app.request("/faculty-manager/departments", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 10);
});

test("fmCreateDepartment: a schema-valid body returns 201 and triggers an audit log", async () => {
  let auditCalled: unknown;
  const app = await buildApp({ createDepartment: async () => ({ ok: true, value: sampleDepartment }) }, {
    log: async (dto) => {
      auditCalled = dto;
    },
  });
  const res = await app.request("/faculty-manager/departments", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Department of CS" }),
  });
  assert.equal(res.status, 201);
  assert.ok(auditCalled);
  assert.equal((auditCalled as { action: string }).action, "department_created");
});

test("fmUpdateDepartment: a non-numeric id param is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ updateDepartment: async () => ({ ok: true, value: sampleDepartment }) });
  const res = await app.request("/faculty-manager/departments/abc", {
    method: "PATCH",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "X" }),
  });
  assert.equal(res.status, 400);
});

test("fmDeleteDepartment: returns the legacy plain message body (no code)", async () => {
  const app = await buildApp({ deleteDepartment: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/faculty-manager/departments/10", {
    method: "DELETE",
    headers: { authorization: `Bearer ${fmToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { message: "Departman obrisan" });
});

// ── Chairs ────────────────────────────────────────────────────────────────────

test("fmGetChairs: missing facultyId is rejected with 400 NO_FACULTY_ASSIGNED", async () => {
  const app = await buildApp({ getChairs: async () => ({ ok: true, value: [sampleChair] }) });
  const res = await app.request("/faculty-manager/departments/10/chairs", { headers: { authorization: `Bearer ${fmToken(null)}` } });
  assert.equal(res.status, 400);
});

test("fmGetChairs: a faculty_manager gets a schema-valid 200", async () => {
  const app = await buildApp({ getChairs: async () => ({ ok: true, value: [sampleChair] }) });
  const res = await app.request("/faculty-manager/departments/10/chairs", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 20);
});

test("fmCreateChair: a schema-valid body returns 201", async () => {
  const app = await buildApp({ createChair: async () => ({ ok: true, value: sampleChair }) });
  const res = await app.request("/faculty-manager/chairs", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ departmentId: 10, name: "Chair of Algorithms" }),
  });
  assert.equal(res.status, 201);
});

test("fmDeleteChair: returns the legacy plain message body (no code)", async () => {
  const app = await buildApp({ deleteChair: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/faculty-manager/chairs/20", {
    method: "DELETE",
    headers: { authorization: `Bearer ${fmToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { message: "Katedra obrisana" });
});

test("fmAssignAssistantToChair: forwards chairId from the path param and departmentId from the body", async () => {
  let received: unknown;
  const app = await buildApp({
    assignAssistantToChair: async (assistantId, facultyId, chairId, departmentId) => {
      received = { assistantId, facultyId, chairId, departmentId };
      return { ok: true, value: undefined };
    },
  });
  const res = await app.request("/faculty-manager/chairs/20/assign-assistant", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assistantId: 30, departmentId: 10 }),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(received, { assistantId: 30, facultyId: 3, chairId: 20, departmentId: 10 });
});

test("fmUnassignAssistantFromChair: forwards null chairId/departmentId", async () => {
  let received: unknown;
  const app = await buildApp({
    assignAssistantToChair: async (assistantId, facultyId, chairId, departmentId) => {
      received = { assistantId, facultyId, chairId, departmentId };
      return { ok: true, value: undefined };
    },
  });
  const res = await app.request("/faculty-manager/chairs/20/unassign-assistant", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ assistantId: 30 }),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(received, { assistantId: 30, facultyId: 3, chairId: null, departmentId: null });
});

// ── Assistants ────────────────────────────────────────────────────────────────

test("fmGetAssistants: a faculty_manager gets a schema-valid list-projection 200", async () => {
  const app = await buildApp({ getAssistants: async () => ({ ok: true, value: [sampleAssistantListItem] }) });
  const res = await app.request("/faculty-manager/assistants", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<Record<string, unknown>>;
  assert.equal("passwordHash" in body[0]!, false);
});

test("fmGetAssistantById: a faculty_manager gets the assistant with authentication secrets stripped as 200", async () => {
  const app = await buildApp({ getAssistantById: async () => ({ ok: true, value: sampleAssistant }) });
  const res = await app.request("/faculty-manager/assistants/30", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal(body.id, 30);
  const serialized = JSON.stringify(body);
  assert.equal("passwordHash" in body, false);
  assert.equal("totpSecret" in body, false);
  assert.equal("totpRecoveryCodes" in body, false);
  assert.equal(serialized.includes("assistant-totp-secret"), false);
  assert.equal(serialized.includes("assistant-recovery-codes"), false);
});

test("fmCreateAssistant: a schema-valid body returns 201 and triggers an audit log", async () => {
  let auditCalled: unknown;
  const app = await buildApp({ createAssistant: async () => ({ ok: true, value: sampleAssistant }) }, {
    log: async (dto) => {
      auditCalled = dto;
    },
  });
  const res = await app.request("/faculty-manager/assistants", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ firstName: "Marko", lastName: "Markovic", email: "marko@example.com", password: "Sup3rSecret!" }),
  });
  assert.equal(res.status, 201);
  const body = (await res.json()) as Record<string, unknown>;
  const serialized = JSON.stringify(body);
  assert.equal("passwordHash" in body, false);
  assert.equal("totpSecret" in body, false);
  assert.equal("totpRecoveryCodes" in body, false);
  assert.equal(serialized.includes("assistant-totp-secret"), false);
  assert.equal(serialized.includes("assistant-recovery-codes"), false);
  assert.equal((auditCalled as { action: string }).action, "assistant_created");
});

test("fmUpdateAssistant: returns the legacy plain message body (no code)", async () => {
  const app = await buildApp({ updateAssistant: async () => ({ ok: true, value: undefined }) });
  const res = await app.request("/faculty-manager/assistants/30", {
    method: "PATCH",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ firstName: "Marko" }),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { message: "Asistent ažuriran" });
});

test("fmActivateAssistant: activating triggers an 'assistant_activated' audit action", async () => {
  let auditCalled: unknown;
  const app = await buildApp({ activateAssistant: async () => ({ ok: true, value: undefined }) }, {
    log: async (dto) => {
      auditCalled = dto;
    },
  });
  const res = await app.request("/faculty-manager/assistants/30/activate", {
    method: "PATCH",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ isActive: true }),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { message: "Status asistenta ažuriran" });
  assert.equal((auditCalled as { action: string }).action, "assistant_activated");
});

test("fmActivateAssistant: deactivating triggers an 'assistant_deactivated' audit action", async () => {
  let auditCalled: unknown;
  const app = await buildApp({ activateAssistant: async () => ({ ok: true, value: undefined }) }, {
    log: async (dto) => {
      auditCalled = dto;
    },
  });
  await app.request("/faculty-manager/assistants/30/activate", {
    method: "PATCH",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ isActive: false }),
  });
  assert.equal((auditCalled as { action: string }).action, "assistant_deactivated");
});

// ── Students ──────────────────────────────────────────────────────────────────

test("fmGetStudents: a faculty_manager gets a schema-valid 200", async () => {
  const app = await buildApp({ getStudents: async () => ({ ok: true, value: [sampleStudent] }) });
  const res = await app.request("/faculty-manager/students", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
});

test("fmGetPendingStudents: routes to /students/pending, not swallowed by /students/:id", async () => {
  let calledPending = false;
  const app = await buildApp({
    getPendingStudents: async () => {
      calledPending = true;
      return { ok: true, value: [sampleStudent] };
    },
    getStudentById: async () => ({ ok: true, value: sampleStudent }),
  });
  const res = await app.request("/faculty-manager/students/pending", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
  assert.equal(calledPending, true);
});

test("fmGetStudentById: a numeric id still resolves to the :id route", async () => {
  let receivedId: number | undefined;
  const app = await buildApp({
    getStudentById: async (id) => {
      receivedId = id;
      return { ok: true, value: sampleStudent };
    },
  });
  const res = await app.request("/faculty-manager/students/40", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
  assert.equal(receivedId, 40);
  const body = (await res.json()) as Record<string, unknown>;
  const serialized = JSON.stringify(body);
  assert.equal("passwordHash" in body, false);
  assert.equal("totpSecret" in body, false);
  assert.equal("totpRecoveryCodes" in body, false);
  assert.equal(serialized.includes("student-totp-secret"), false);
  assert.equal(serialized.includes("student-recovery-codes"), false);
});

test("fmActivateStudent: activating triggers a 'student_activated' audit action", async () => {
  let auditCalled: unknown;
  const app = await buildApp({ activateStudent: async () => ({ ok: true, value: undefined }) }, {
    log: async (dto) => {
      auditCalled = dto;
    },
  });
  const res = await app.request("/faculty-manager/students/40/activate", {
    method: "PATCH",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ isActive: true }),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { message: "Status studenta ažuriran" });
  assert.equal((auditCalled as { action: string }).action, "student_activated");
});

test("fmApproveStudent: approves exactly the path id as this faculty manager", async () => {
  let call: unknown;
  const app = await buildApp({}, undefined, undefined, {
    approve: async (actor, ids) => { call = { actor, ids }; return { ok: true, value: { approved: ids, alreadyApproved: [] } }; },
  });
  const res = await app.request("/faculty-manager/students/40/approve", {
    method: "PATCH",
    headers: { authorization: `Bearer ${fmToken()}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { message: "Nalog studenta je odobren" });
  assert.deepEqual(call, { actor: { id: 1, role: "faculty_manager", facultyId: 3 }, ids: [40] });
});

// ── Study programs ────────────────────────────────────────────────────────────

test("fmGetStudyPrograms: a faculty_manager gets a schema-valid 200", async () => {
  const app = await buildApp({ getStudyPrograms: async () => ({ ok: true, value: [sampleStudyProgram] }) });
  const res = await app.request("/faculty-manager/study-programs", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 200);
});

test("fmCreateStudyProgram: a schema-valid body returns 201", async () => {
  const app = await buildApp({ createStudyProgram: async () => ({ ok: true, value: sampleStudyProgram }) });
  const res = await app.request("/faculty-manager/study-programs", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Software Engineering", shortName: "SE" }),
  });
  assert.equal(res.status, 201);
});

test("fmSetStudyProgramActive: returns the updated study program (not a bare message)", async () => {
  const app = await buildApp({ setStudyProgramActive: async () => ({ ok: true, value: { ...sampleStudyProgram, isActive: false } }) });
  const res = await app.request("/faculty-manager/study-programs/50/activate", {
    method: "PATCH",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ isActive: false }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as { isActive: boolean };
  assert.equal(body.isActive, false);
});

// ── Error mapping / invalid-shape guards ──────────────────────────────────────

test("fmGetDepartments: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getDepartments: async () => Err("boom", 500) });
  const res = await app.request("/faculty-manager/departments", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 500);
});

test("fmGetDepartments: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({ getDepartments: async () => ({ ok: true, value: [{ ...sampleDepartment, id: "x" as never }] }) });
  const res = await app.request("/faculty-manager/departments", { headers: { authorization: `Bearer ${fmToken()}` } });
  assert.equal(res.status, 500);
});
