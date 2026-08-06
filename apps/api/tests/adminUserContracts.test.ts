import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IAdminService } from "../src/Domain/services/admin/IAdminService";
import type { IInstitutionService } from "../src/Domain/services/institution/IInstitutionService";
import type { FacultyManager } from "../src/Domain/models/FacultyManager";
import type { Assistant } from "../src/Domain/models/Assistant";
import type { Student } from "../src/Domain/models/Student";
import type { University } from "../src/Domain/models/University";
import type { Faculty } from "../src/Domain/models/Faculty";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(adminService: Partial<IAdminService>, institutionService: Partial<IInstitutionService> = {}) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createAdminRouter } = await import("../src/Presentation/routes/admin/adminRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/admin", createAdminRouter(adminService as IAdminService, institutionService as IInstitutionService));
  return app;
}

const superAdminToken = (sub = 1) => signToken({ sub, email: "admin@example.com", role: "super_admin" });
const facultyManagerToken = (sub = 2) => signToken({ sub, email: "fm@example.com", role: "faculty_manager", facultyId: 3 });

const sampleManager: FacultyManager = {
  id: 1,
  facultyId: 3,
  email: "fm@example.com",
  passwordHash: "hash",
  firstName: "Marko",
  lastName: "Markovic",
  twoFactorEnabled: false,
  twoFactorMethod: null,
  totpSecret: "manager-totp-secret",
  totpRecoveryCodes: "manager-recovery-codes",
  lastLoginAt: null,
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

const sampleAssistant: Assistant = {
  id: 2,
  email: "assistant@example.com",
  passwordHash: "hash",
  firstName: "Ana",
  lastName: "Anic",
  isActive: true,
  lastLoginAt: null,
  twoFactorEnabled: false,
  twoFactorMethod: "none",
  totpSecret: "assistant-totp-secret",
  totpRecoveryCodes: "assistant-recovery-codes",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  universityId: 1,
  facultyId: 3,
  departmentId: null,
  chairId: null,
};

const sampleStudent: Student = {
  id: 3,
  smer: "IT",
  indexNumber: 123,
  enrollmentYear: 2024,
  lastName: "Petrovic",
  firstName: "Petar",
  email: "student@example.com",
  passwordHash: "hash",
  grupa: 1,
  isActive: true,
  isApproved: true,
  twoFactorEnabled: false,
  twoFactorMethod: "none",
  totpSecret: "student-totp-secret",
  totpRecoveryCodes: "student-recovery-codes",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  universityId: 1,
  facultyId: 3,
  allowDuplicateIndex: false,
};

const sampleUniversity: University = {
  id: 1,
  name: "Univerzitet",
  shortName: "UNI",
  city: "Beograd",
  country: null,
  contactEmail: null,
  website: null,
  plan: "starter",
  licenseActive: null,
  licenseExpiresAt: null,
  licenseUpdatedAt: null,
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

const sampleFaculty: Faculty = {
  id: 3,
  universityId: 1,
  name: "Fakultet",
  shortName: "FAK",
  city: null,
  contactEmail: null,
  website: null,
  plan: "starter",
  licenseActive: null,
  licenseExpiresAt: null,
  licenseUpdatedAt: null,
  isActive: true,
  logoUrl: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

// ── Faculty managers ─────────────────────────────────────────────────────

test("adminUserListManagers: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getAllFacultyManagers: async () => ({ ok: true, value: [sampleManager] }) });

  const res = await app.request("/admin/faculty-managers");

  assert.equal(res.status, 401);
});

test("adminUserListManagers: a non-super_admin role is rejected with 403", async () => {
  const app = await buildApp({ getAllFacultyManagers: async () => ({ ok: true, value: [sampleManager] }) });

  const res = await app.request("/admin/faculty-managers", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 403);
});

test("adminUserListManagers: a super_admin gets a schema-valid manager array as 200", async () => {
  const app = await buildApp({ getAllFacultyManagers: async () => ({ ok: true, value: [sampleManager] }) });

  const res = await app.request("/admin/faculty-managers", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<Record<string, unknown>>;
  assert.equal("passwordHash" in body[0]!, false);
  assert.equal("totpSecret" in body[0]!, false);
  assert.equal("totpRecoveryCodes" in body[0]!, false);
  assert.equal(JSON.stringify(body).includes("manager-totp-secret"), false);
  assert.equal(JSON.stringify(body).includes("manager-recovery-codes"), false);
});

test("adminUserGetManagersByFaculty: returns managers scoped to a faculty as 200", async () => {
  const app = await buildApp({ getFacultyManagersByFaculty: async () => ({ ok: true, value: [sampleManager] }) });

  const res = await app.request("/admin/faculties/3/managers", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
});

test("adminUserCreateManager: a super_admin creates a manager, gets 201 with authentication secrets stripped", async () => {
  const app = await buildApp({
    createFacultyManager: async () => ({ ok: true, value: sampleManager }),
  });

  const res = await app.request("/admin/faculty-managers", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ facultyId: 3, email: "fm@example.com", firstName: "Marko", lastName: "Markovic", password: "Password123!" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal("passwordHash" in body, false);
  assert.equal("totpSecret" in body, false);
  assert.equal("totpRecoveryCodes" in body, false);
  assert.equal(JSON.stringify(body).includes("manager-totp-secret"), false);
  assert.equal(JSON.stringify(body).includes("manager-recovery-codes"), false);
});

test("adminUserUpdateManager: a super_admin updates a manager, gets the legacy Serbian message", async () => {
  const app = await buildApp({ updateFacultyManager: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/admin/faculty-managers/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ firstName: "Marko" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Menadžer ažuriran");
});

test("adminUserActivateManager: activating a manager returns the legacy Serbian message", async () => {
  const app = await buildApp({ updateFacultyManager: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/admin/faculty-managers/1/activate", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ isActive: false }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Status menadžera ažuriran");
});

test("adminUserResetManagerPassword: returns the literal temporaryPassword field", async () => {
  const app = await buildApp({
    resetFacultyManagerPassword: async () => ({ ok: true, value: { temporaryPassword: "TempPass123!" } }),
  });

  const res = await app.request("/admin/faculty-managers/1/reset-password", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string; temporaryPassword: string };
  assert.equal(body.message, "Lozinka je resetovana");
  assert.equal(body.temporaryPassword, "TempPass123!");
});

test("adminUserDeleteManager: deleting a manager returns the legacy Serbian message", async () => {
  const app = await buildApp({ deleteFacultyManager: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/admin/faculty-managers/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Menadžer obrisan");
});

// ── Assistants ───────────────────────────────────────────────────────────

test("adminUserListAssistants: a super_admin gets a paged result as 200", async () => {
  const app = await buildApp({
    getAllAssistantsPaged: async () => ({
      ok: true,
      value: { data: [{ id: 2, firstName: "Ana", lastName: "Anic", email: "a@example.com", isActive: true, facultyId: 3, universityId: 1 }], total: 1, page: 1, limit: 10, totalPages: 1 },
    }),
  });

  const res = await app.request("/admin/assistants", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
});

test("adminUserGetAssistant: an existing assistant returns 200 with authentication secrets stripped", async () => {
  const app = await buildApp({ getAssistantById: async () => ({ ok: true, value: sampleAssistant }) });

  const res = await app.request("/admin/assistants/2", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal("passwordHash" in body, false);
  assert.equal("totpSecret" in body, false);
  assert.equal("totpRecoveryCodes" in body, false);
  assert.equal(JSON.stringify(body).includes("assistant-totp-secret"), false);
  assert.equal(JSON.stringify(body).includes("assistant-recovery-codes"), false);
});

test("adminUserUpdateAssistantInstitution: returns the legacy Serbian message", async () => {
  const app = await buildApp({ updateAssistantInstitution: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/admin/assistants/2/institution", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ facultyId: 3 }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Institucionalna veza ažurirana");
});

test("adminUserActivateAssistant: returns the legacy Serbian message", async () => {
  const app = await buildApp({ activateAssistant: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/admin/assistants/2/activate", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ isActive: true }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Status asistenta ažuriran");
});

// ── Students ─────────────────────────────────────────────────────────────

test("adminUserListStudents: a super_admin gets a paged result as 200 with authentication secrets stripped", async () => {
  const app = await buildApp({
    getAllStudentsPaged: async () => ({ ok: true, value: { data: [sampleStudent], total: 1, page: 1, limit: 10, totalPages: 1 } }),
  });

  const res = await app.request("/admin/students", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: Array<Record<string, unknown>> };
  assert.equal("passwordHash" in body.data[0]!, false);
  assert.equal("totpSecret" in body.data[0]!, false);
  assert.equal("totpRecoveryCodes" in body.data[0]!, false);
  assert.equal(JSON.stringify(body).includes("student-totp-secret"), false);
  assert.equal(JSON.stringify(body).includes("student-recovery-codes"), false);
});

test("adminUserActivateStudent: returns the legacy Serbian message", async () => {
  const app = await buildApp({ activateStudent: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/admin/students/3/activate", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ isActive: false }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Status studenta ažuriran");
});

test("adminUserUpdateStudentFaculty: returns the legacy Serbian message", async () => {
  const app = await buildApp({ updateStudentFaculty: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/admin/students/3/faculty", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ universityId: 1, facultyId: 3 }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Fakultet studenta promenjen. Prethodni podaci su obrisani.");
});

// ── Faculty logo ─────────────────────────────────────────────────────────

test("adminUserUploadFacultyLogo: a super_admin uploads a logo, gets the updated faculty as 200", async () => {
  const app = await buildApp({}, { uploadFacultyLogo: async () => ({ ok: true, value: { ...sampleFaculty, logoUrl: "https://cdn/logo.png" } }) });

  const res = await app.request("/admin/faculties/3/logo", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ logoBase64: "data:image/png;base64,AAAA" }),
  });

  assert.equal(res.status, 200);
});

test("adminUserDeleteFacultyLogo: a super_admin removes a logo, gets the updated faculty as 200", async () => {
  const app = await buildApp({}, { deleteFacultyLogo: async () => ({ ok: true, value: sampleFaculty }) });

  const res = await app.request("/admin/faculties/3/logo", {
    method: "DELETE",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
});

// ── Universities & faculties ─────────────────────────────────────────────

test("adminUserListUniversities: a super_admin gets a university array as 200", async () => {
  const app = await buildApp({}, { getAllUniversities: async () => ({ ok: true, value: [sampleUniversity] }) });

  const res = await app.request("/admin/universities", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
});

test("adminUserGetUniversity: an existing university returns 200", async () => {
  const app = await buildApp({}, { getUniversityById: async () => ({ ok: true, value: sampleUniversity }) });

  const res = await app.request("/admin/universities/1", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
});

test("adminUserGetUniversity: a missing university returns 200 with a null body (legacy behavior preserved)", async () => {
  const app = await buildApp({}, { getUniversityById: async () => ({ ok: true, value: null }) });

  const res = await app.request("/admin/universities/999", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body, null);
});

test("adminUserCreateUniversity: a super_admin creates a university, gets 201", async () => {
  let received: unknown;
  const app = await buildApp({}, {
    createUniversity: async (data) => {
      received = data;
      return { ok: true, value: sampleUniversity };
    },
  });

  const res = await app.request("/admin/universities", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Univerzitet", shortName: "UNI", city: "Beograd" }),
  });

  assert.equal(res.status, 201);
  assert.deepEqual(received, {
    name: "Univerzitet", shortName: "UNI", city: "Beograd",
    country: null, contactEmail: null, website: null, plan: "starter",
    licenseActive: null, licenseExpiresAt: null, licenseUpdatedAt: null, isActive: true,
  });
});

test("adminUserUpdateUniversity: a super_admin updates a university, gets 200", async () => {
  const app = await buildApp({}, { updateUniversity: async () => ({ ok: true, value: { ...sampleUniversity, name: "Novo ime" } }) });

  const res = await app.request("/admin/universities/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Novo ime" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as University;
  assert.equal(body.name, "Novo ime");
});

test("adminUserDeleteUniversity: returns the legacy Serbian message", async () => {
  const app = await buildApp({}, { deleteUniversity: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/admin/universities/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Univerzitet obrisan");
});

test("adminUserListFaculties: a super_admin gets a faculty array as 200", async () => {
  const app = await buildApp({}, { getFacultiesByUniversity: async () => ({ ok: true, value: [sampleFaculty] }) });

  const res = await app.request("/admin/faculties?universityId=1", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
});

test("adminUserContractManifest: all 22 routes are super_admin-only and Android-targeted", async () => {
  const { adminUserContractManifest } = await import("../src/Presentation/contracts/adminUser/adminUserContracts");

  assert.equal(adminUserContractManifest.routes.length, 22);
  for (const route of adminUserContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["super_admin"] });
    assert.deepEqual(route.clientTargets, ["typescript", "android"]);
  }
});
