import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { ScoreSheet } from "../src/Domain/models/ScoreSheet";
import type { StudentSheetView } from "../src/Domain/dto/scoresheet/ScoreSheetViewDto";

process.env.JWT_SECRET = "test-secret";
process.env.CACHE_PREFIX = `test:student-sheet-visibility:${randomUUID()}`;

/**
 * Per-column student visibility (#22). Three independent staff-controlled gates decide whether a
 * column reaches a student: `isHidden` (assistant-side grid collapse, legacy), `studentVisible`
 * (hard unpublish) and `releaseAt` (scheduled release). `_buildView` is private, so these drive it
 * through the public `getSheetForStudent` with a stubbed repo layer.
 */

const STUDENT_ID = 9;
const SHEET_ID = 5;

type ColumnStub = {
  id: number;
  name: string;
  isHidden?: boolean;
  studentVisible?: boolean;
  releaseAt?: Date | string | null;
  formula?: string | null;
  type?: "text" | "number" | "formula";
};

function buildSheet(columns: ColumnStub[], cellValues: Record<number, string>): ScoreSheet {
  return {
    id: SHEET_ID,
    name: "Sheet A",
    academicYear: "2025/2026",
    subject: { id: 3, name: "Math", code: "MTH101" },
    columns: columns.map((c, i) => ({
      id: c.id,
      name: c.name,
      type: c.type ?? "number",
      formula: c.formula ?? null,
      position: i,
      maxPoints: 10,
      passThreshold: null,
      isHidden: c.isHidden ?? false,
      studentVisible: c.studentVisible ?? true,
      releaseAt: c.releaseAt ?? null,
    })),
    rows: [{
      id: 11,
      position: 0,
      studentId: STUDENT_ID,
      studentName: "Petar Petrović",
      indexNumber: "2020/0001",
      cells: Object.entries(cellValues).map(([columnId, value], i) => ({
        id: i + 1, value, column: { id: Number(columnId) },
      })),
    }],
  } as unknown as ScoreSheet;
}

let nextSheetId = SHEET_ID;

async function viewFor(sheet: ScoreSheet): Promise<StudentSheetView> {
  // Imported lazily: the module graph reads shared/config at import time, which requires
  // JWT_SECRET to already be set (same pattern as the *Contracts.test.ts files).
  const { StudentSheetQueryService } = await import("../src/Application/services/scoresheet/StudentSheetQueryService");
  const service = new StudentSheetQueryService(
    {} as never,
    { getSheetFull: async () => ({ ok: true, value: sheet }) } as never,
    { findEnrollment: async () => ({ ok: true, value: { id: 1 } }) } as never,
  );
  const result = await service.getSheetForStudent(STUDENT_ID, nextSheetId++);
  assert.equal(result.ok, true);
  return (result as { ok: true; value: StudentSheetView }).value;
}

const visibleIds = (view: StudentSheetView) => view.columns.map((c) => c.id);

test("studentVisible=false hides the column from the student", async () => {
  const view = await viewFor(buildSheet(
    [{ id: 1, name: "Midterm" }, { id: 2, name: "Draft grade", studentVisible: false }],
    { 1: "8", 2: "3" },
  ));

  assert.deepEqual(visibleIds(view), [1]);
});

test("a future releaseAt withholds the column, a past one releases it", async () => {
  const future = new Date(Date.now() + 60 * 60 * 1000);
  const past = new Date(Date.now() - 60 * 60 * 1000);

  const view = await viewFor(buildSheet(
    [
      { id: 1, name: "Released", releaseAt: past },
      { id: 2, name: "Scheduled", releaseAt: future },
      { id: 3, name: "No schedule" },
    ],
    { 1: "8", 2: "5", 3: "7" },
  ));

  assert.deepEqual(visibleIds(view), [1, 3]);
});

test("a withheld column's value is not shipped in computedCells", async () => {
  // The column is absent from `columns`, but computedCells is keyed by column id — without an
  // explicit projection the grade would still travel in the JSON payload.
  const view = await viewFor(buildSheet(
    [{ id: 1, name: "Midterm" }, { id: 2, name: "Final", studentVisible: false }],
    { 1: "8", 2: "3" },
  ));

  assert.equal(view.row?.computedCells[1], "8");
  assert.equal(Object.hasOwn(view.row!.computedCells, 2), false);
});

test("a visible formula over a withheld column still computes from the real value", async () => {
  // Dropping withheld columns from the formula input would silently compute against 0. The
  // withheld input is excluded from the payload, but must still feed the visible total.
  const view = await viewFor(buildSheet(
    [
      { id: 1, name: "Midterm" },
      { id: 2, name: "Final", studentVisible: false },
      { id: 3, name: "Total", type: "formula", formula: "col1+col2" },
    ],
    { 1: "8", 2: "4" },
  ));

  assert.deepEqual(visibleIds(view), [1, 3]);
  assert.equal(view.row?.computedCells[3], "12");
  assert.equal(Object.hasOwn(view.row!.computedCells, 2), false);
});

test("isHidden stays independent of studentVisible", async () => {
  // An assistant collapsing a column in their own grid must not unpublish it, and vice versa —
  // this separation is the whole point of adding studentVisible rather than reusing isHidden.
  const view = await viewFor(buildSheet(
    [
      { id: 1, name: "Collapsed for staff", isHidden: true, studentVisible: true },
      { id: 2, name: "Published", isHidden: false, studentVisible: true },
    ],
    { 1: "8", 2: "9" },
  ));

  assert.deepEqual(visibleIds(view), [2]);
});

test("columns predating the migration default to visible", async () => {
  // Rows serialized before `studentVisible` existed read back as undefined through the cache.
  const sheet = buildSheet([{ id: 1, name: "Legacy" }], { 1: "8" });
  delete (sheet.columns[0] as { studentVisible?: boolean }).studentVisible;

  const view = await viewFor(sheet);

  assert.deepEqual(visibleIds(view), [1]);
});
