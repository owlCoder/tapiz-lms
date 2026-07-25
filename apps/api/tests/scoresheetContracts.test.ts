import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IScoreSheetService } from "../src/Domain/services/scoresheet/IScoreSheetService";
import type { IBulkGradeImportService } from "../src/Domain/services/scoresheet/IBulkGradeImportService";
import type { IScoresheetVersionService } from "../src/Domain/services/scoresheet/version/IScoresheetVersionService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildScoreSheetApp(
  scoreSheetService: Partial<IScoreSheetService>,
  bulkGradeImportService: Partial<IBulkGradeImportService> = {},
) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createScoreSheetRouter } = await import("../src/Presentation/routes/scoresheet/scoreSheetRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route(
    "/score-sheets",
    createScoreSheetRouter(
      scoreSheetService as IScoreSheetService,
      bulkGradeImportService as IBulkGradeImportService,
    ),
  );
  return app;
}

async function buildVersionApp(versionService: Partial<IScoresheetVersionService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createSheetVersionRouter } = await import("../src/Presentation/routes/scoresheet/scoresheetVersionRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/versions", createSheetVersionRouter(versionService as IScoresheetVersionService));
  return app;
}

const studentToken = () => signToken({ sub: 9, email: "student@example.com", role: "student" });
const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });

const sampleColumn = {
  id: 1,
  name: "Test 1",
  type: "number" as const,
  formula: null,
  position: 0,
  maxPoints: 10,
  passThreshold: null,
  isHidden: false,
  studentVisible: true,
  releaseAt: null,
  sheet_id: 5,
};

const sampleSheetListItem = {
  id: 5,
  name: "Sheet A",
  academicYear: "2025/2026",
  isActive: true,
  isLocked: false,
  createdAt: "2025-01-01T00:00:00.000Z",
  updatedAt: "2025-01-01T00:00:00.000Z",
  subject_id: 3,
  assistant_id: 7,
  columns: [sampleColumn],
};

const sampleSheetFull = {
  id: 5,
  name: "Sheet A",
  academicYear: "2025/2026",
  isLocked: false,
  subject: { id: 3, name: "Math", code: "MTH101" },
  columns: [
    {
      id: 1, name: "Test 1", type: "number" as const, maxPoints: 10, passThreshold: null,
      position: 0, formula: null, isHidden: false, studentVisible: true, releaseAt: null,
    },
  ],
  rows: [
    {
      id: 11, position: 0, studentId: 9, studentName: "Petar Petrović", indexNumber: "2020/0001",
      transferredFromYear: null, computedCells: { "1": "8" },
    },
  ],
};

const sampleStudentSheetView = {
  sheetId: 5,
  sheetName: "Sheet A",
  academicYear: "2025/2026",
  subjectName: "Math",
  subjectCode: "MTH101",
  columns: [
    { id: 1, name: "Test 1", type: "number" as const, maxPoints: 10, passThreshold: null, position: 0, formula: null, isHidden: false },
  ],
  row: { studentName: "Petar Petrović", indexNumber: "2020/0001", computedCells: { "1": "8" } },
};

const sampleSubjectWithSheets = {
  subject: { id: 3, name: "Math", code: "MTH101", absenceThreshold: 5 },
  sheets: [{ id: 5, name: "Sheet A", academicYear: "2025/2026" }],
};

const sampleVersion = {
  id: 1,
  label: "Before exam",
  snapshot: sampleSheetFull,
  parentVersionId: null,
  isFullSnapshot: true,
  createdAt: "2025-01-01T00:00:00.000Z",
  createdByName: "Assistant Name",
};

// ── Student routes ───────────────────────────────────────────────────────────

test("scoreSheetStudentSubjects: without a bearer token is rejected with 401", async () => {
  const app = await buildScoreSheetApp({
    listSubjectsWithSheetsForStudent: async () => ({ ok: true, value: [sampleSubjectWithSheets] }),
  });

  const res = await app.request("/score-sheets/student/subjects");

  assert.equal(res.status, 401);
});

test("scoreSheetStudentSubjects: an assistant is rejected with 403", async () => {
  const app = await buildScoreSheetApp({
    listSubjectsWithSheetsForStudent: async () => ({ ok: true, value: [sampleSubjectWithSheets] }),
  });

  const res = await app.request("/score-sheets/student/subjects", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("scoreSheetStudentSubjects: a student gets a schema-valid list as 200", async () => {
  const app = await buildScoreSheetApp({
    listSubjectsWithSheetsForStudent: async () => ({ ok: true, value: [sampleSubjectWithSheets] }),
  });

  const res = await app.request("/score-sheets/student/subjects", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ subject: { id: number } }>;
  assert.equal(body[0]?.subject.id, 3);
});

test("scoreSheetStudentSheet: an invalid sheetId param is rejected with 400", async () => {
  const app = await buildScoreSheetApp({
    getSheetForStudent: async () => ({ ok: true, value: sampleStudentSheetView }),
  });

  const res = await app.request("/score-sheets/student/sheet/not-a-number", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 400);
});

test("scoreSheetStudentSheet: a student gets a schema-valid view as 200", async () => {
  const app = await buildScoreSheetApp({
    getSheetForStudent: async () => ({ ok: true, value: sampleStudentSheetView }),
  });

  const res = await app.request("/score-sheets/student/sheet/5", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { sheetId: number };
  assert.equal(body.sheetId, 5);
});

test("scoreSheetStudentSheet: the student column shape carries no staff publication fields", async () => {
  // `studentVisible`/`releaseAt` are an assistant's unpublished grading plan (e.g. "results land
  // Friday 18:00"). A column that reaches a student has already passed both gates, so the student
  // DTO (`StudentSheetColumnView`) deliberately omits them and `StudentSheetQueryService._buildView`
  // never populates them. Note `respond()` validates but does not strip unknown keys (it sends the
  // serialized payload, not Zod's parsed output), so keeping them out of the DTO — not relying on
  // schema stripping — is what actually prevents the leak.
  const app = await buildScoreSheetApp({
    getSheetForStudent: async () => ({ ok: true, value: sampleStudentSheetView }),
  });

  const res = await app.request("/score-sheets/student/sheet/5", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { columns: Record<string, unknown>[] };
  assert.equal(Object.hasOwn(body.columns[0], "studentVisible"), false);
  assert.equal(Object.hasOwn(body.columns[0], "releaseAt"), false);
});

// ── Assistant: list / get / create ────────────────────────────────────────────

test("scoreSheetList: without a bearer token is rejected with 401", async () => {
  const app = await buildScoreSheetApp({ listBySubject: async () => ({ ok: true, value: [sampleSheetListItem] }) });

  const res = await app.request("/score-sheets?subjectId=3");

  assert.equal(res.status, 401);
});

test("scoreSheetList: a student is rejected with 403", async () => {
  const app = await buildScoreSheetApp({ listBySubject: async () => ({ ok: true, value: [sampleSheetListItem] }) });

  const res = await app.request("/score-sheets?subjectId=3", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("scoreSheetList: a missing subjectId query is rejected with 400", async () => {
  const app = await buildScoreSheetApp({ listBySubject: async () => ({ ok: true, value: [sampleSheetListItem] }) });

  const res = await app.request("/score-sheets", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("scoreSheetList: an assistant gets a schema-valid list as 200 (no subject/assistant/rows fields)", async () => {
  const app = await buildScoreSheetApp({ listBySubject: async () => ({ ok: true, value: [sampleSheetListItem] }) });

  const res = await app.request("/score-sheets?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<Record<string, unknown>>;
  assert.equal(body[0]?.id, 5);
  assert.equal("subject" in body[0]!, false);
  assert.equal("rows" in body[0]!, false);
});

test("scoreSheetList: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildScoreSheetApp({
    listBySubject: async () => ({ ok: true, value: [{ ...sampleSheetListItem, isActive: "yes" as never }] }),
  });

  const res = await app.request("/score-sheets?subjectId=3", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("scoreSheetGet: a not-found sheet surfaces as 404 SHEET_NOT_FOUND", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildScoreSheetApp({ getSheet: async () => ErrCode(MessageCode.SHEET_NOT_FOUND) });

  const res = await app.request("/score-sheets/5", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "SHEET_NOT_FOUND");
});

test("scoreSheetGet: the contract declares a 404 response (matches runtime SHEET_NOT_FOUND behavior)", async () => {
  const { scoreSheetGetContract } = await import("../src/Presentation/contracts/scoresheet/scoreSheetContracts");

  assert.ok(scoreSheetGetContract.responses[404], "scoreSheetGetContract must declare a 404 response");
});

test("scoreSheetGet: an assistant gets a schema-valid full view as 200", async () => {
  const app = await buildScoreSheetApp({ getSheet: async () => ({ ok: true, value: sampleSheetFull }) });

  const res = await app.request("/score-sheets/5", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number; rows: Array<{ id: number }> };
  assert.equal(body.id, 5);
  assert.equal(body.rows[0]?.id, 11);
});

test("scoreSheetCreate: an invalid body is rejected with 400", async () => {
  const app = await buildScoreSheetApp({ createSheet: async () => ({ ok: true, value: sampleSheetFull }) });

  const res = await app.request("/score-sheets", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3 }),
  });

  assert.equal(res.status, 400);
});

test("scoreSheetCreate: a schema-valid body from an assistant is created as 201", async () => {
  const app = await buildScoreSheetApp({
    createSheet: async () => ({
      ok: true,
      value: {
        id: 5, name: "Sheet A", academicYear: "2025/2026", isActive: true, isLocked: false,
        createdAt: "2025-01-01T00:00:00.000Z", updatedAt: "2025-01-01T00:00:00.000Z",
        subject: { id: 3, name: "Math", code: "MTH101" }, columns: [], rows: [],
      },
    }),
  });

  const res = await app.request("/score-sheets", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 3, name: "Sheet A", academicYear: "2025/2026" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 5);
});

// ── Assistant: lock state / mutations returning { ok: true } ─────────────────

test("scoreSheetSetCell: a schema-valid body returns { ok: true } as 200", async () => {
  const app = await buildScoreSheetApp({ setCellValue: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/score-sheets/cells", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ rowId: 11, columnId: 1, value: "8" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean };
  assert.equal(body.ok, true);
});

test("scoreSheetSetCell: a locked sheet surfaces as 423 SHEET_LOCKED", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildScoreSheetApp({ setCellValue: async () => ErrCode(MessageCode.SHEET_LOCKED) });

  const res = await app.request("/score-sheets/cells", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ rowId: 11, columnId: 1, value: "8" }),
  });

  assert.equal(res.status, 423);
});

test("scoreSheetSetCell: the contract declares a 423 response (matches runtime SHEET_LOCKED behavior)", async () => {
  const { scoreSheetSetCellContract } = await import("../src/Presentation/contracts/scoresheet/scoreSheetContracts");

  assert.ok(scoreSheetSetCellContract.responses[423], "scoreSheetSetCellContract must declare a 423 response");
});

test("scoreSheetLock: an assistant locking a sheet gets { ok: true } as 200", async () => {
  const app = await buildScoreSheetApp({ lockSheet: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/score-sheets/5/lock", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean };
  assert.equal(body.ok, true);
});

// ── Assistant: columns / rows ──────────────────────────────────────────────────

test("scoreSheetAddColumn: a schema-valid body returns the created column as 201", async () => {
  const app = await buildScoreSheetApp({ addColumn: async () => ({ ok: true, value: sampleColumn }) });

  const res = await app.request("/score-sheets/5/columns", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "Test 1", type: "number" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 1);
});

test("scoreSheetAddRow: a schema-valid body returns the created row as 201", async () => {
  const app = await buildScoreSheetApp({
    addRow: async () => ({
      ok: true,
      value: { id: 11, position: 0, studentId: null, studentName: "New Student", indexNumber: null, transferredFromYear: null, sheet_id: 5 },
    }),
  });

  const res = await app.request("/score-sheets/5/rows", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ studentName: "New Student" }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 11);
});

test("scoreSheetDeleteRow: the contract declares a 423 response (matches runtime SHEET_LOCKED behavior)", async () => {
  const { scoreSheetDeleteRowContract } = await import("../src/Presentation/contracts/scoresheet/scoreSheetContracts");

  assert.ok(scoreSheetDeleteRowContract.responses[423], "scoreSheetDeleteRowContract must declare a 423 response");
});

// ── Assistant: import students / transfer ─────────────────────────────────────

test("scoreSheetImportStudents: an assistant gets a schema-valid { added, updated } as 200", async () => {
  const app = await buildScoreSheetApp({ importStudents: async () => ({ ok: true, value: { added: 3, updated: 1 } }) });

  const res = await app.request("/score-sheets/5/import-students", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { added: number; updated: number };
  assert.equal(body.added, 3);
  assert.equal(body.updated, 1);
});

test("scoreSheetTransfer: a schema-valid body returns { transferred } as 200", async () => {
  const app = await buildScoreSheetApp({ transferPoints: async () => ({ ok: true, value: { transferred: 5 } }) });

  const res = await app.request("/score-sheets/transfer", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      sourceSheetId: 1, targetSheetId: 2, columnMapping: [{ sourceColId: 1, targetColId: 2 }],
    }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { transferred: number };
  assert.equal(body.transferred, 5);
});

// ── Bulk grade import ───────────────────────────────────────────────────────

test("bulkGradeImportCommit: a schema-valid body returns applied/skipped/errors as 200", async () => {
  const app = await buildScoreSheetApp(
    {},
    { commit: async () => ({ ok: true, value: { applied: 2, skipped: 0, errors: [] } }) },
  );

  const res = await app.request("/score-sheets/bulk-grade-import/commit", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      sheetId: 5, columnId: 1, rows: [{ studentIdentifier: "2020/0001", value: "8" }],
    }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { applied: number };
  assert.equal(body.applied, 2);
});

test("bulkGradeImportCommit: a student is rejected with 403", async () => {
  const app = await buildScoreSheetApp(
    {},
    { commit: async () => ({ ok: true, value: { applied: 0, skipped: 0, errors: [] } }) },
  );

  const res = await app.request("/score-sheets/bulk-grade-import/commit", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sheetId: 5, columnId: 1, rows: [{ studentIdentifier: "x", value: "1" }] }),
  });

  assert.equal(res.status, 403);
});

test("bulkGradeImportPreview: a missing file field is rejected with 400 FILE_FIELD_REQUIRED", async () => {
  const app = await buildScoreSheetApp({}, { preview: async () => ({ ok: true, value: null as never }) });

  const form = new FormData();
  form.set("sheetId", "5");
  form.set("columnId", "1");

  const res = await app.request("/score-sheets/bulk-grade-import/preview", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
    body: form,
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "FILE_FIELD_REQUIRED");
});

test("bulkGradeImportPreview: a schema-valid file + context returns a preview result as 200", async () => {
  const app = await buildScoreSheetApp(
    {},
    {
      preview: async () => ({
        ok: true,
        value: {
          sheetId: 5, columnId: 1, columnName: "Test 1", totalRows: 1, okCount: 1, errorCount: 0,
          rows: [{ rowIndex: 0, studentIdentifier: "2020/0001", resolvedStudentId: 9, value: "8", status: "ok" as const }],
        },
      }),
    },
  );

  const form = new FormData();
  form.set("sheetId", "5");
  form.set("columnId", "1");
  form.set("file", new File(["a,b"], "grades.csv", { type: "text/csv" }));

  const res = await app.request("/score-sheets/bulk-grade-import/preview", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
    body: form,
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { totalRows: number };
  assert.equal(body.totalRows, 1);
});

// ── Versioning ─────────────────────────────────────────────────────────────────

test("scoresheetVersionCreate: without a bearer token is rejected with 401", async () => {
  const app = await buildVersionApp({ createVersion: async () => ({ ok: true, value: sampleVersion }) });

  const res = await app.request("/versions", { method: "POST" });

  assert.equal(res.status, 401);
});

test("scoresheetVersionCreate: a student is rejected with 403", async () => {
  const app = await buildVersionApp({ createVersion: async () => ({ ok: true, value: sampleVersion }) });

  const res = await app.request("/versions", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sheetId: 5, label: "x", snapshot: {} }),
  });

  assert.equal(res.status, 403);
});

test("scoresheetVersionCreate: a schema-valid body is created as 201", async () => {
  const app = await buildVersionApp({ createVersion: async () => ({ ok: true, value: sampleVersion }) });

  const res = await app.request("/versions", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ sheetId: 5, label: "Before exam", snapshot: sampleSheetFull }),
  });

  assert.equal(res.status, 201);
  const body = (await res.json()) as { id: number; label: string };
  assert.equal(body.id, 1);
  assert.equal(body.label, "Before exam");
});

test("scoresheetVersionList: a missing sheetId query is rejected with 400", async () => {
  const app = await buildVersionApp({ getVersionsBySheet: async () => ({ ok: true, value: [sampleVersion] }) });

  const res = await app.request("/versions", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("scoresheetVersionList: an assistant gets a schema-valid list as 200", async () => {
  const app = await buildVersionApp({ getVersionsBySheet: async () => ({ ok: true, value: [sampleVersion] }) });

  const res = await app.request("/versions?sheetId=5", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("scoresheetVersionGet: an invalid id param is rejected with 400", async () => {
  const app = await buildVersionApp({ getVersionById: async () => ({ ok: true, value: sampleVersion }) });

  const res = await app.request("/versions/not-a-number", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("scoresheetVersionGet: a not-found version surfaces as 404 VERSION_NOT_FOUND (explicit null check)", async () => {
  const app = await buildVersionApp({ getVersionById: async () => ({ ok: true, value: null }) });

  const res = await app.request("/versions/999", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "VERSION_NOT_FOUND");
});

test("scoresheetVersionGet: the contract declares a 404 response (matches runtime VERSION_NOT_FOUND behavior)", async () => {
  const { scoresheetVersionGetContract } = await import("../src/Presentation/contracts/scoresheet/scoresheetVersionContracts");

  assert.ok(scoresheetVersionGetContract.responses[404], "scoresheetVersionGetContract must declare a 404 response");
});

test("scoresheetVersionGet: an assistant gets a schema-valid version as 200", async () => {
  const app = await buildVersionApp({ getVersionById: async () => ({ ok: true, value: sampleVersion }) });

  const res = await app.request("/versions/1", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number };
  assert.equal(body.id, 1);
});

// ── Client targeting ──────────────────────────────────────────────────────────

test("scoreSheetContractManifest: exactly 5 routes target android (3 student/list/get, plus cell)", async () => {
  const { scoreSheetContractManifest } = await import("../src/Presentation/contracts/scoresheet/scoreSheetContracts");

  const androidRoutes = scoreSheetContractManifest.routes.filter((c) => c.clientTargets.includes("android"));
  const androidOperationIds = androidRoutes.map((c) => c.operationId).sort();

  assert.deepEqual(androidOperationIds, [
    "scoreSheetGet",
    "scoreSheetList",
    "scoreSheetSetCell",
    "scoreSheetStudentSheet",
    "scoreSheetStudentSubjects",
  ]);
});

test("scoreSheetContractManifest: all other routes are typescript-only (no android target)", async () => {
  const { scoreSheetContractManifest } = await import("../src/Presentation/contracts/scoresheet/scoreSheetContracts");

  const tsOnlyRoutes = scoreSheetContractManifest.routes.filter((c) => !c.clientTargets.includes("android"));

  assert.equal(tsOnlyRoutes.length, scoreSheetContractManifest.routes.length - 5);
  for (const route of tsOnlyRoutes) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});

test("bulkGradeImportContractManifest and scoresheetVersionContractManifest: typescript-only (no android consumer found)", async () => {
  const { bulkGradeImportContractManifest } = await import("../src/Presentation/contracts/scoresheet/bulkGradeImportContracts");
  const { scoresheetVersionContractManifest } = await import("../src/Presentation/contracts/scoresheet/scoresheetVersionContracts");

  for (const route of [...bulkGradeImportContractManifest.routes, ...scoresheetVersionContractManifest.routes]) {
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});
