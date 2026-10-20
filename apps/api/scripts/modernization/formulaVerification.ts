import { FormulaHelper } from "../../src/Domain/utils/formulaHelper";
import type { ColumnType } from "../../src/Domain/models/ScoreColumn";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

type Row = Record<string, unknown>;
type WebColumn = { id: number; name: string; type: ColumnType; formula: string | null; position: number; maxPoints: number | null; passThreshold: number | null; isHidden: boolean; studentVisible: boolean };
type WebEvaluator = (cells: Record<number, string>, columns: WebColumn[]) => Record<number, string>;
export interface GradeSnapshot {
  score_sheets: Row[];
  score_columns: Row[];
  score_rows: Row[];
  score_cells: Row[];
}

function compute(snapshot: GradeSnapshot, applyFormulas: WebEvaluator) {
  const results = new Map<number, { api: Record<number, string>; web: Record<number, string> }>();
  let formulaColumns = 0, evaluatedCells = 0, invalidReferences = 0, baselineDifferences = 0;
  for (const sheet of snapshot.score_sheets) {
    const columns = snapshot.score_columns.filter(column => column.sheet_id === sheet.id).sort((a, b) => Number(a.position) - Number(b.position) || Number(a.id) - Number(b.id));
    const columnIds = new Set(columns.map(column => Number(column.id)));
    for (const column of columns.filter(column => column.type === "formula" && column.formula)) {
      formulaColumns++;
      for (const match of String(column.formula).matchAll(/col(\d+)/gi)) if (!columnIds.has(Number(match[1]))) invalidReferences++;
    }
    for (const row of snapshot.score_rows.filter(row => row.sheet_id === sheet.id)) {
      const cells = snapshot.score_cells.filter(cell => cell.row_id === row.id);
      const apiColumns = columns.map(column => ({ id: Number(column.id), type: String(column.type) as ColumnType, formula: column.formula === null ? null : String(column.formula) }));
      const api = FormulaHelper.buildComputedCells(cells.map(cell => ({ column: { id: Number(cell.column_id) }, value: cell.value === null ? null : String(cell.value) })), apiColumns);
      const raw = Object.fromEntries(cells.map(cell => [Number(cell.column_id), cell.value === null ? "" : String(cell.value)]));
      const webColumns: WebColumn[] = columns.map(column => ({
        id: Number(column.id), name: String(column.name), type: String(column.type) as ColumnType,
        formula: column.formula === null ? null : String(column.formula), position: Number(column.position),
        maxPoints: column.maxPoints === null ? null : Number(column.maxPoints),
        passThreshold: column.passThreshold === null ? null : Number(column.passThreshold), isHidden: Boolean(column.isHidden), studentVisible: Boolean(column.student_visible),
      }));
      const web = applyFormulas(raw, webColumns);
      for (const column of columns.filter(column => column.type === "formula" && column.formula)) {
        evaluatedCells++;
        if (api[Number(column.id)] !== (web[Number(column.id)] ?? "")) baselineDifferences++;
      }
      results.set(Number(row.id), { api, web });
    }
  }
  return { results, formulaColumns, evaluatedCells, invalidReferences, baselineDifferences };
}

/** Runs the actual application evaluators; returns only aggregate verification results. */
export async function verifyFormulas(source: GradeSnapshot, target: GradeSnapshot) {
  // The web workspace is ESM/bundler TypeScript; load its real evaluator with tsx rather
  // than compiling web sources as CommonJS or duplicating formula implementations.
  const moduleUrl = pathToFileURL(resolve(__dirname, "../../../web/src/utils/scoreSheet/scoreSheetCalculations.ts")).href;
  const web = await import(moduleUrl) as { applyFormulas: WebEvaluator };
  if (typeof web.applyFormulas !== "function") throw new Error("Web formula evaluator unavailable.");
  const expected = compute(source, web.applyFormulas), actual = compute(target, web.applyFormulas);
  let apiMismatches = 0, webMismatches = 0;
  for (const [id, result] of expected.results) {
    const copied = actual.results.get(id);
    if (!copied || JSON.stringify(result.api) !== JSON.stringify(copied.api)) apiMismatches++;
    if (!copied || JSON.stringify(result.web) !== JSON.stringify(copied.web)) webMismatches++;
  }
  const rowSetsMatch = expected.results.size === actual.results.size;
  return {
    formulaColumns: expected.formulaColumns, evaluatedFormulaCells: expected.evaluatedCells,
    sourceInvalidReferences: expected.invalidReferences, targetInvalidReferences: actual.invalidReferences,
    existingApiWebDifferences: expected.baselineDifferences,
    apiMismatchedRows: apiMismatches, webMismatchedRows: webMismatches,
    matches: rowSetsMatch && expected.formulaColumns === actual.formulaColumns && apiMismatches === 0 && webMismatches === 0,
  };
}
