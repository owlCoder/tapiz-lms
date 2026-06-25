import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IInstitutionService } from "../src/Domain/services/institution/IInstitutionService";
import type { University } from "../src/Domain/models/University";
import type { Faculty } from "../src/Domain/models/Faculty";
import type { Department } from "../src/Domain/models/Department";
import type { Chair } from "../src/Domain/models/Chair";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(institutionService: Partial<IInstitutionService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createAdminInstitutionRouter } = await import("../src/Presentation/routes/admin/adminInstitutionRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/institutions/admin", createAdminInstitutionRouter(institutionService as IInstitutionService));
  return app;
}

const superAdminToken = (sub = 1) => signToken({ sub, email: "admin@example.com", role: "super_admin" });
const facultyManagerToken = (sub = 2) => signToken({ sub, email: "fm@example.com", role: "faculty_manager", facultyId: 3 });

const sampleUniversity: University = {
  id: 1,
  name: "University of Test",
  shortName: "UoT",
  city: null,
  country: "Serbia",
  contactEmail: null,
  website: null,
  plan: "starter",
  licenseActive: false,
  licenseExpiresAt: null,
  licenseUpdatedAt: null,
  isActive: true,
  createdAt: null,
};

const sampleFaculty: Faculty = {
  id: 10,
  universityId: 1,
  name: "Faculty of Test",
  shortName: "FoT",
  city: null,
  contactEmail: null,
  website: null,
  plan: "starter",
  licenseActive: false,
  licenseExpiresAt: null,
  licenseUpdatedAt: null,
  isActive: true,
  logoUrl: null,
  createdAt: null,
};

const sampleDepartment: Department = {
  id: 100,
  facultyId: 10,
  name: "Department of Test",
  shortName: null,
  isActive: true,
  createdAt: null,
};

const sampleChair: Chair = {
  id: 1000,
  departmentId: 100,
  name: "Chair of Test",
  shortName: null,
  isActive: true,
  createdAt: null,
};

// ── Auth gate (shared across all sub-resources, asserted once per representative route) ──────

test("adminInstitutionCreateUniversity: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ createUniversity: async () => ({ ok: true, value: sampleUniversity }) });

  const res = await app.request("/institutions/admin/universities", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "U", shortName: "U" }),
  });

  assert.equal(res.status, 401);
});

test("adminInstitutionCreateUniversity: a non-super_admin role is rejected with 403", async () => {
  const app = await buildApp({ createUniversity: async () => ({ ok: true, value: sampleUniversity }) });

  const res = await app.request("/institutions/admin/universities", {
    method: "POST",
    headers: { authorization: `Bearer ${facultyManagerToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "U", shortName: "U" }),
  });

  assert.equal(res.status, 403);
});

// ── Universities ──────────────────────────────────────────────────────────────

test("adminInstitutionCreateUniversity: a super_admin creates a university, gets 201 with country defaulted to Serbia", async () => {
  let received: unknown;
  const app = await buildApp({
    createUniversity: async (data) => {
      received = data;
      return { ok: true, value: sampleUniversity };
    },
  });

  const res = await app.request("/institutions/admin/universities", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "University of Test", shortName: "UoT" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as University;
  assert.equal(body.id, 1);
  assert.equal((received as { country: string | null }).country, "Serbia");
  assert.equal((received as { plan: string }).plan, "starter");
  assert.equal((received as { licenseActive: boolean | null }).licenseActive, false);
});

test("adminInstitutionUpdateUniversity: a super_admin updates a university, gets 200", async () => {
  let receivedId: number | undefined;
  const app = await buildApp({
    updateUniversity: async (id) => {
      receivedId = id;
      return { ok: true, value: { ...sampleUniversity, name: "Renamed" } };
    },
  });

  const res = await app.request("/institutions/admin/universities/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Renamed" }),
  });

  assert.equal(res.status, 200);
  assert.equal(receivedId, 1);
  const body = (await res.json()) as University;
  assert.equal(body.name, "Renamed");
});

test("adminInstitutionUpdateUniversity: an empty body is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ updateUniversity: async () => ({ ok: true, value: sampleUniversity }) });

  const res = await app.request("/institutions/admin/universities/1", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 400);
});

test("adminInstitutionSetUniversityLicense: always returns 410 with the retirement message, ignoring the service", async () => {
  const app = await buildApp({});

  const res = await app.request("/institutions/admin/universities/1/license", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ plan: "pro", licenseActive: true }),
  });

  assert.equal(res.status, 410);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Ručno postavljanje plana je ukinuto. Koristite /api/admin/licenses.");
});

test("adminInstitutionDeleteUniversity: a super_admin deletes a university, gets the Serbian confirmation message", async () => {
  const app = await buildApp({ deleteUniversity: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/institutions/admin/universities/1", {
    method: "DELETE",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Univerzitet obrisan");
});

test("adminInstitutionDeleteUniversity: a not-found university surfaces the service error status", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ deleteUniversity: async () => ErrCode(MessageCode.UNIVERSITY_NOT_FOUND) });

  const res = await app.request("/institutions/admin/universities/999", {
    method: "DELETE",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 404);
});

// ── Faculties ─────────────────────────────────────────────────────────────────

test("adminInstitutionCreateFaculty: a super_admin creates a faculty, gets 201", async () => {
  const app = await buildApp({ createFaculty: async () => ({ ok: true, value: sampleFaculty }) });

  const res = await app.request("/institutions/admin/faculties", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ universityId: 1, name: "Faculty of Test", shortName: "FoT" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as Faculty;
  assert.equal(body.id, 10);
});

test("adminInstitutionUpdateFaculty: a super_admin updates a faculty, gets 200", async () => {
  const app = await buildApp({ updateFaculty: async () => ({ ok: true, value: { ...sampleFaculty, name: "Renamed" } }) });

  const res = await app.request("/institutions/admin/faculties/10", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Renamed" }),
  });

  assert.equal(res.status, 200);
});

test("adminInstitutionSetFacultyLicense: always returns 410 with the retirement message", async () => {
  const app = await buildApp({});

  const res = await app.request("/institutions/admin/faculties/10/license", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({}),
  });

  assert.equal(res.status, 410);
});

test("adminInstitutionDeleteFaculty: a super_admin deletes a faculty, gets the Serbian confirmation message", async () => {
  const app = await buildApp({ deleteFaculty: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/institutions/admin/faculties/10", {
    method: "DELETE",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Fakultet obrisan");
});

// ── Departments ───────────────────────────────────────────────────────────────

test("adminInstitutionListDepartmentsByFaculty: a super_admin lists departments for a faculty", async () => {
  let receivedFacId: number | undefined;
  const app = await buildApp({
    getDepartmentsByFaculty: async (facId) => {
      receivedFacId = facId;
      return { ok: true, value: [sampleDepartment] };
    },
  });

  const res = await app.request("/institutions/admin/faculties/10/departments", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(receivedFacId, 10);
  const body = (await res.json()) as Department[];
  assert.equal(body[0]?.id, 100);
});

test("adminInstitutionCreateDepartment: a super_admin creates a department, gets 201", async () => {
  const app = await buildApp({ createDepartment: async () => ({ ok: true, value: sampleDepartment }) });

  const res = await app.request("/institutions/admin/departments", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ facultyId: 10, name: "Department of Test" }),
  });

  assert.equal(res.status, 201);
});

test("adminInstitutionUpdateDepartment: a super_admin updates a department, gets 200", async () => {
  const app = await buildApp({ updateDepartment: async () => ({ ok: true, value: { ...sampleDepartment, name: "Renamed" } }) });

  const res = await app.request("/institutions/admin/departments/100", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Renamed" }),
  });

  assert.equal(res.status, 200);
});

test("adminInstitutionDeleteDepartment: a super_admin deletes a department, gets the Serbian confirmation message", async () => {
  const app = await buildApp({ deleteDepartment: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/institutions/admin/departments/100", {
    method: "DELETE",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Departman obrisan");
});

// ── Chairs ────────────────────────────────────────────────────────────────────

test("adminInstitutionListChairsByDepartment: a super_admin lists chairs for a department", async () => {
  const app = await buildApp({ getChairsByDepartment: async () => ({ ok: true, value: [sampleChair] }) });

  const res = await app.request("/institutions/admin/departments/100/chairs", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Chair[];
  assert.equal(body[0]?.id, 1000);
});

test("adminInstitutionCreateChair: a super_admin creates a chair, gets 201", async () => {
  const app = await buildApp({ createChair: async () => ({ ok: true, value: sampleChair }) });

  const res = await app.request("/institutions/admin/chairs", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ departmentId: 100, name: "Chair of Test" }),
  });

  assert.equal(res.status, 201);
});

test("adminInstitutionUpdateChair: a super_admin updates a chair, gets 200", async () => {
  const app = await buildApp({ updateChair: async () => ({ ok: true, value: { ...sampleChair, name: "Renamed" } }) });

  const res = await app.request("/institutions/admin/chairs/1000", {
    method: "PATCH",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Renamed" }),
  });

  assert.equal(res.status, 200);
});

test("adminInstitutionDeleteChair: a super_admin deletes a chair, gets the Serbian confirmation message", async () => {
  const app = await buildApp({ deleteChair: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/institutions/admin/chairs/1000", {
    method: "DELETE",
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Katedra obrisana");
});

// ── Response-shape integrity ────────────────────────────────────────────────────

test("adminInstitutionListDepartmentsByFaculty: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getDepartmentsByFaculty: async () => ({ ok: true, value: [{ ...sampleDepartment, id: "not-a-number" as never }] }),
  });

  const res = await app.request("/institutions/admin/faculties/10/departments", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 500);
});

// ── Manifest sanity ───────────────────────────────────────────────────────────

test("adminInstitutionContractManifest: all 16 routes are super_admin-only and typescript-only (no Android consumer)", async () => {
  const { adminInstitutionContractManifest } = await import("../src/Presentation/contracts/admin/adminInstitutionContracts");

  assert.equal(adminInstitutionContractManifest.routes.length, 16);
  for (const route of adminInstitutionContractManifest.routes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
    assert.deepEqual(route.security, { type: "bearer", roles: ["super_admin"] });
  }
});
