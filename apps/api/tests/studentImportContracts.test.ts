import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IStudentImportService } from "../src/Domain/services/admin/IStudentImportService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(importService: Partial<IStudentImportService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createStudentImportRouter } = await import("../src/presentation/routes/admin/studentImportRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/admin", createStudentImportRouter(importService as IStudentImportService));
  return app;
}

const samplePreview = {
  totalRows: 1,
  createCount: 1,
  conflictCount: 0,
  errorCount: 0,
  rows: [
    {
      rowIndex: 0,
      firstName: "Mila",
      lastName: "Jovic",
      email: "mila@student.ac.rs",
      smer: "PR",
      indexNumber: "42",
      enrollmentYear: "2024",
      grupa: "3",
      status: "create" as const,
    },
  ],
};

const sampleCommit = {
  created: 1,
  skipped: 0,
  emailsSent: 1,
  emailsFailed: 0,
  rows: samplePreview.rows,
};

const CSV = "firstName,lastName,email,smer,indexNumber,enrollmentYear\nMila,Jovic,mila@student.ac.rs,PR,42,2024";

const assistantToken = () => signToken({ sub: 7, email: "a@example.com", role: "assistant", facultyId: 2 });
const facultyManagerToken = (facultyId: number | null = 2) =>
  signToken({ sub: 9, email: "fm@example.com", role: "faculty_manager", facultyId, universityId: 1 });

function post(app: Hono, path: string, token?: string, body: unknown = { csv: CSV }) {
  return app.request(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

// ── studentImportPreview ───────────────────────────────────────────────────────

test("studentImportPreview: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ preview: async () => ({ ok: true, value: samplePreview }) });

  const res = await post(app, "/admin/students/import/preview");

  assert.equal(res.status, 401);
});

test("studentImportPreview: an assistant is rejected with 403", async () => {
  const app = await buildApp({ preview: async () => ({ ok: true, value: samplePreview }) });

  const res = await post(app, "/admin/students/import/preview", assistantToken());

  assert.equal(res.status, 403);
});

test("studentImportPreview: a faculty manager gets a schema-valid summary as 200", async () => {
  const app = await buildApp({ preview: async () => ({ ok: true, value: samplePreview }) });

  const res = await post(app, "/admin/students/import/preview", facultyManagerToken());

  assert.equal(res.status, 200);
  const body = (await res.json()) as typeof samplePreview;
  assert.equal(body.createCount, 1);
  assert.equal(body.rows[0]?.status, "create");
});

test("studentImportPreview: a missing csv field is rejected with 400", async () => {
  const app = await buildApp({ preview: async () => ({ ok: true, value: samplePreview }) });

  const res = await post(app, "/admin/students/import/preview", facultyManagerToken(), {});

  assert.equal(res.status, 400);
});

test("studentImportPreview: a header error from the service surfaces as 400", async () => {
  const app = await buildApp({
    preview: async () => ({ ok: false, error: { message: "CSV je prazan" }, statusCode: 400 }) as never,
  });

  const res = await post(app, "/admin/students/import/preview", facultyManagerToken());

  assert.equal(res.status, 400);
});

// ── studentImportCommit ────────────────────────────────────────────────────────

test("studentImportCommit: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ commit: async () => ({ ok: true, value: sampleCommit }) });

  const res = await post(app, "/admin/students/import/commit");

  assert.equal(res.status, 401);
});

test("studentImportCommit: an assistant is rejected with 403", async () => {
  const app = await buildApp({ commit: async () => ({ ok: true, value: sampleCommit }) });

  const res = await post(app, "/admin/students/import/commit", assistantToken());

  assert.equal(res.status, 403);
});

test("studentImportCommit: a faculty manager with no faculty claim is rejected with 403", async () => {
  const app = await buildApp({ commit: async () => ({ ok: true, value: sampleCommit }) });

  const res = await post(app, "/admin/students/import/commit", facultyManagerToken(null));

  assert.equal(res.status, 403);
});

test("studentImportCommit: the caller's own faculty is used, not anything from the payload", async () => {
  let received: { universityId: number | null; facultyId: number } | null = null;
  const app = await buildApp({
    commit: async (_csv, universityId, facultyId) => {
      received = { universityId, facultyId };
      return { ok: true, value: sampleCommit };
    },
  });

  const res = await post(app, "/admin/students/import/commit", facultyManagerToken(2), {
    csv: CSV,
    // A caller trying to plant students into another faculty must be ignored.
    facultyId: 999,
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { universityId: 1, facultyId: 2 });
});

test("studentImportCommit: returns the created/skipped counts as 200", async () => {
  const app = await buildApp({
    commit: async () => ({
      ok: true,
      value: { ...sampleCommit, created: 3, skipped: 2, emailsSent: 3, emailsFailed: 0 },
    }),
  });

  const res = await post(app, "/admin/students/import/commit", facultyManagerToken());

  assert.equal(res.status, 200);
  const body = (await res.json()) as { created: number; skipped: number };
  assert.equal(body.created, 3);
  assert.equal(body.skipped, 2);
});

test("studentImportCommit: a failed delivery is reported, not turned into an error", async () => {
  // The accounts exist either way; reporting a 5xx here would tell the admin the import
  // did not happen when it did.
  const app = await buildApp({
    commit: async () => ({
      ok: true,
      value: { ...sampleCommit, created: 2, emailsSent: 0, emailsFailed: 2 },
    }),
  });

  const res = await post(app, "/admin/students/import/commit", facultyManagerToken());

  assert.equal(res.status, 200);
  const body = (await res.json()) as { created: number; emailsFailed: number };
  assert.equal(body.created, 2);
  assert.equal(body.emailsFailed, 2);
});
