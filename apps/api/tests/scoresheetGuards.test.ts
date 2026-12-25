import { test } from "node:test";
import assert from "node:assert/strict";
import "./testLifecycle";
import { CellService } from "../src/Application/services/scoresheet/CellService";
import { SheetService } from "../src/Application/services/scoresheet/SheetService";
import { TransferService } from "../src/Application/services/scoresheet/transfer/TransferService";
import { ScoresheetVersionBaseService } from "../src/Application/services/scoresheet/version/ScoresheetVersionBaseService";
import { FormulaHelper } from "../src/Domain/utils/formulaHelper";
import { MessageCode } from "../src/shared/errorCode";
import type { Result } from "../src/shared/result";

process.env.JWT_SECRET = "test-secret";

/** Points are the data that cannot be recreated: these guard every way of overwriting or losing them. */

const ok = <T>(value: T) => ({ ok: true as const, value });
const allow = { checkAccess: async () => true };
const deny = { checkAccess: async () => false };
const sheet = (id: number, over: Record<string, unknown> = {}) => ({
  id, isLocked: false, subject: { id: 1 }, academicYear: "2026/27", columns: [{ id: id * 10 }], rows: [], ...over,
});

function assertCode(result: Result<unknown>, code: MessageCode): void {
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.error.code, code);
}

/** Repository whose writes fail the test: a rejected request must not reach the database. */
const noWrites = new Proxy({}, { get: (_t, name) => () => assert.fail(`unexpected write: ${String(name)}`) });

test("a cell cannot be written into a column of another sheet", async () => {
  const service = new CellService(
    noWrites as never,
    { findRowById: async () => ok({ sheet: sheet(1), studentId: 5 }) } as never,
    { findColumnById: async () => ok({ sheet: sheet(2) }) } as never,
    allow as never,
  );
  assertCode(await service.setCellValue(7, 100, 20, "10"), MessageCode.COLUMN_NOT_FOUND);
});

test("a locked sheet cannot be deleted", async () => {
  const service = new SheetService(
    { getSheetHeader: async () => ok(sheet(1, { isLocked: true })) } as never,
    {} as never, {} as never, allow as never, noWrites as never,
  );
  assertCode(await service.deleteSheet(7, 1), MessageCode.SHEET_LOCKED);
});

/** Points are kept by law: nothing that holds an entered value can be deleted. */
const withPoints = { hasValues: async () => ok(true) };

test("a sheet, row or column with entered points cannot be deleted", async () => {
  const { ColumnService } = await import("../src/Application/services/scoresheet/ColumnService");
  const { RowService } = await import("../src/Application/services/scoresheet/RowService");
  const scopes: unknown[] = [];
  const cells = { hasValues: async (scope: unknown) => (scopes.push(scope), withPoints.hasValues()) };
  const sheets = new SheetService(
    { getSheetHeader: async () => ok(sheet(1)), deleteSheet: async () => assert.fail("deleted") } as never,
    {} as never, {} as never, allow as never, cells as never,
  );
  const rows = new RowService(
    { findRowById: async () => ok({ sheet: sheet(1), studentId: 5 }), deleteRow: async () => assert.fail("deleted") } as never,
    {} as never, allow as never, cells as never,
  );
  const columns = new ColumnService(
    { findColumnById: async () => ok({ sheet: sheet(1) }), deleteColumn: async () => assert.fail("deleted") } as never,
    {} as never, allow as never, cells as never,
  );
  assertCode(await sheets.deleteSheet(7, 1), MessageCode.POINTS_RETAINED);
  assertCode(await rows.deleteRow(7, 2), MessageCode.POINTS_RETAINED);
  assertCode(await columns.deleteColumn(7, 3), MessageCode.POINTS_RETAINED);
  assert.deepEqual(scopes, [{ sheetId: 1 }, { rowId: 2 }, { columnId: 3 }]);
});

test("an empty row can still be removed", async () => {
  const { RowService } = await import("../src/Application/services/scoresheet/RowService");
  const deleted: number[] = [];
  const rows = new RowService(
    { findRowById: async () => ok({ sheet: sheet(1), studentId: null }), deleteRow: async (id: number) => (deleted.push(id), ok(undefined)) } as never,
    {} as never, allow as never, { hasValues: async () => ok(false) } as never,
  );
  assert.equal((await rows.deleteRow(7, 2)).ok, true);
  assert.deepEqual(deleted, [2]);
});

test("students cannot be imported into a locked sheet", async () => {
  const { EnrollmentService } = await import("../src/Application/services/scoresheet/shared/EnrollmentService");
  const service = new EnrollmentService(
    { getSheetFull: async () => ok(sheet(1, { isLocked: true })) } as never,
    noWrites as never, noWrites as never, allow as never,
  );
  assertCode(await service.importStudents(7, 1), MessageCode.SHEET_LOCKED);
});

test("importing students adds the missing ones with a single insert", async () => {
  const { EnrollmentService } = await import("../src/Application/services/scoresheet/shared/EnrollmentService");
  const student = (id: number) => ({ id, firstName: "Ana", lastName: "Perić", smer: "PR", indexNumber: id, enrollmentYear: 2024 });
  const inserts: unknown[][] = [];
  const service = new EnrollmentService(
    { getSheetFull: async () => ok(sheet(1, { rows: [{ id: 1, studentId: 5, studentName: "Perić Ana", indexNumber: "PR 5/2024" }] })) } as never,
    { addRows: async (rows: unknown[]) => (inserts.push(rows), ok([])) } as never,
    { findEnrolledStudents: async () => ok([student(5), student(6), student(7)]) } as never,
    allow as never,
  );
  assert.deepEqual(await service.importStudents(7, 1), ok({ added: 2, updated: 0 }));
  assert.equal(inserts.length, 1);
  assert.deepEqual((inserts[0] as { studentName: string; indexNumber: string }[]).map((row) => [row.studentName, row.indexNumber]),
    [["Perić Ana", "PR 6/2024"], ["Perić Ana", "PR 7/2024"]]);
});

function transferService(target: Record<string, unknown>) {
  return new TransferService(
    { getSheetFull: async (id: number) => ok(id === 1 ? sheet(1) : sheet(2, target)) } as never,
    noWrites as never, noWrites as never, allow as never,
  );
}

test("points cannot be transferred into a locked sheet", async () => {
  const result = await transferService({ isLocked: true }).transferPoints(7, 1, 2, [{ sourceColId: 10, targetColId: 20 }]);
  assertCode(result, MessageCode.SHEET_LOCKED);
});

test("a transfer cannot target a column outside the target sheet", async () => {
  const result = await transferService({}).transferPoints(7, 1, 2, [{ sourceColId: 10, targetColId: 999 }]);
  assertCode(result, MessageCode.COLUMN_NOT_FOUND);
});

test("sheet history is closed to an assistant without access to the subject", async () => {
  const service = new ScoresheetVersionBaseService(
    {
      save: async () => assert.fail("saved"),
      listBySheet: async () => assert.fail("listed"),
      findById: async () => ok({ id: 3, sheet_id: 1, snapshot: {} }),
    } as never,
    { getSheetHeader: async () => ok(sheet(1)) } as never,
    deny as never,
  );
  assertCode(await service.getVersionsBySheet(7, 1), MessageCode.ACCESS_DENIED);
  assertCode(await service.getVersionById(7, 3), MessageCode.ACCESS_DENIED);
  assertCode(await service.createVersion({ sheetId: 1, assistantId: 7, label: "x", snapshot: {} }), MessageCode.ACCESS_DENIED);
});

test("a cell that points outside the sheet is skipped instead of breaking the whole sheet", () => {
  const computed = FormulaHelper.buildComputedCells(
    [{ column: undefined as never, value: "9" }, { column: { id: 10 }, value: "4" }],
    [{ id: 10, type: "number", formula: null }],
  );
  assert.deepEqual(computed, { 10: "4" });
});

test("a transfer copies the mapped points and marks the rows with one statement", async () => {
  const written: unknown[] = [];
  const marked: unknown[] = [];
  const source = sheet(1, { rows: [{ id: 1, studentId: 5, cells: [{ column: { id: 10 }, value: "7" }] }, { id: 2, studentId: 6, cells: [] }] });
  const target = sheet(2, { rows: [{ id: 3, studentId: 5 }, { id: 4, studentId: 6 }] });
  const service = new TransferService(
    { getSheetFull: async (id: number) => ok(id === 1 ? source : target) } as never,
    { upsertCells: async (cells: unknown) => (written.push(cells), ok(undefined)) } as never,
    { markTransferred: async (...args: unknown[]) => (marked.push(args), ok(undefined)) } as never,
    allow as never,
  );
  const result = await service.transferPoints(7, 1, 2, [{ sourceColId: 10, targetColId: 20 }]);
  assert.deepEqual(result, ok({ transferred: 1 }));
  assert.deepEqual(written, [[{ rowId: 3, columnId: 20, value: "7" }]]);
  assert.deepEqual(marked, [[[3], "2026/27"]]);
});
