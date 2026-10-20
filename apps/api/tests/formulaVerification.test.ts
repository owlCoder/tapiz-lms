import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyFormulas, type GradeSnapshot } from "../scripts/modernization/formulaVerification";

function fixture(): GradeSnapshot {
  return {
    score_sheets: [{ id: 1 }], score_rows: [{ id: 1, sheet_id: 1 }, { id: 2, sheet_id: 1, studentId: null }],
    score_columns: [
      { id: 10, sheet_id: 1, position: 0, name: "Points", type: "number", formula: null, maxPoints: 100, passThreshold: null },
      { id: 11, sheet_id: 1, position: 1, name: "Total", type: "formula", formula: "col10 * 2", maxPoints: 200, passThreshold: null },
    ],
    score_cells: [{ id: 1, row_id: 1, column_id: 10, value: "12.5" }, { id: 2, row_id: 2, column_id: 10, value: "0" }],
  };
}

test("rehearsal evaluates real API and web formulas for every row, including unlinked rows", async () => {
  const report = await verifyFormulas(fixture(), fixture());
  assert.equal(report.formulaColumns, 1);
  assert.equal(report.evaluatedFormulaCells, 2);
  assert.equal(report.matches, true);
  assert.equal(report.existingApiWebDifferences, 0);
});

test("real formula verification catches changed imported points and bad column references", async () => {
  const changed = fixture(); changed.score_cells[0].value = "15";
  const report = await verifyFormulas(fixture(), changed);
  assert.equal(report.matches, false);
  assert.equal(report.apiMismatchedRows, 1);
  assert.equal(report.webMismatchedRows, 1);
  const invalid = fixture(); invalid.score_columns[1].formula = "col999 + 1";
  assert.equal((await verifyFormulas(invalid, invalid)).sourceInvalidReferences, 1);
  assert.ok(!JSON.stringify(report).includes("12.5"));
});
