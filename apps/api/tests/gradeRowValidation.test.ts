import { test } from "node:test";
import assert from "node:assert/strict";

import {
  ColumnSpec,
  StudentLookup,
  extractRows,
  validateGradeRows,
  validateValue,
} from "../src/Application/services/scoresheet/bulk_import/gradeRowValidation";

const column: ColumnSpec = { id: 10, name: "Kolokvijum 1", maxPoints: 20 };

function lookupOf(entries: Array<[string, number]>): StudentLookup {
  return { enrolledByIndex: new Map(entries) };
}

// ── extractRows ────────────────────────────────────────────────────────────────

test("extractRows reads indexNumber and value columns regardless of order/case", () => {
  const result = extractRows("Value,IndexNumber\n18,123\n9,456");
  assert.ok(!("headerError" in result));
  assert.deepEqual(result.rows, [
    { studentIdentifier: "123", value: "18" },
    { studentIdentifier: "456", value: "9" },
  ]);
});

test("extractRows trims fields", () => {
  const result = extractRows("indexNumber,value\n  123 , 18 ");
  assert.ok(!("headerError" in result));
  assert.deepEqual(result.rows, [{ studentIdentifier: "123", value: "18" }]);
});

test("extractRows reports a header error when required columns are missing", () => {
  const result = extractRows("foo,bar\n1,2");
  assert.ok("headerError" in result);
});

test("extractRows reports empty CSV", () => {
  const result = extractRows("");
  assert.ok("headerError" in result);
});

test("extractRows ignores blank trailing lines", () => {
  const result = extractRows("indexNumber,value\n123,18\n\n");
  assert.ok(!("headerError" in result));
  assert.equal(result.rows.length, 1);
});

// ── validateValue ────────────────────────────────────────────────────────────

test("validateValue accepts an in-range number", () => {
  assert.equal(validateValue("18", column), null);
  assert.equal(validateValue("0", column), null);
  assert.equal(validateValue("20", column), null);
});

test("validateValue rejects out-of-range, negative, non-numeric and empty", () => {
  assert.ok(validateValue("21", column));
  assert.ok(validateValue("-1", column));
  assert.ok(validateValue("abc", column));
  assert.ok(validateValue("", column));
});

test("validateValue allows any non-negative number when maxPoints is null", () => {
  const open: ColumnSpec = { id: 1, name: "Open", maxPoints: null };
  assert.equal(validateValue("999", open), null);
});

// ── validateGradeRows ──────────────────────────────────────────────────────────

test("maps a known enrolled student to ok with resolved id", () => {
  const rows = validateGradeRows(
    [{ studentIdentifier: "PR 1/2024", value: "18" }],
    column,
    lookupOf([["pr 1/2024", 7]]),
  );
  assert.deepEqual(rows[0], {
    rowIndex: 0, studentIdentifier: "PR 1/2024", value: "18",
    resolvedStudentId: 7, status: "ok",
  });
});

test("flags student not found / not enrolled", () => {
  const rows = validateGradeRows(
    [{ studentIdentifier: "PR 99/2024", value: "18" }],
    column,
    lookupOf([["pr 1/2024", 7]]),
  );
  assert.equal(rows[0].status, "error");
  assert.equal(rows[0].resolvedStudentId, null);
});

test("flags value out of range but still resolves the student id", () => {
  const rows = validateGradeRows(
    [{ studentIdentifier: "PR 1/2024", value: "50" }],
    column,
    lookupOf([["pr 1/2024", 7]]),
  );
  assert.equal(rows[0].status, "error");
  assert.equal(rows[0].resolvedStudentId, 7);
  assert.equal(rows[0].errorCode, "VALUE_EXCEEDS_MAX");
});

test("flags the second occurrence of a duplicate student", () => {
  const rows = validateGradeRows(
    [
      { studentIdentifier: "PR 1/2024", value: "18" },
      { studentIdentifier: "PR 1/2024", value: "12" },
    ],
    column,
    lookupOf([["pr 1/2024", 7]]),
  );
  assert.equal(rows[0].status, "ok");
  assert.equal(rows[1].status, "error");
  assert.equal(rows[1].errorCode, "DUPLICATE_IN_FILE");
});

test("flags a missing identifier", () => {
  const rows = validateGradeRows(
    [{ studentIdentifier: "", value: "18" }],
    column,
    lookupOf([["pr 1/2024", 7]]),
  );
  assert.equal(rows[0].status, "error");
  assert.equal(rows[0].resolvedStudentId, null);
});

test("matches identifiers case-insensitively", () => {
  const rows = validateGradeRows(
    [{ studentIdentifier: "pr 1/2024", value: "18" }],
    column,
    lookupOf([["pr 1/2024", 7]]),
  );
  assert.equal(rows[0].status, "ok");
  assert.equal(rows[0].resolvedStudentId, 7);
});
