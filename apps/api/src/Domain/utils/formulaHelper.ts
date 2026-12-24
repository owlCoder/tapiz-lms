import { evalFormula } from "./evalFormula";
import type { ColumnType } from "../models/ScoreColumn";

export class FormulaHelper {
  static buildComputedCells(
    cells: { column: { id: number }; value: string | null }[],
    columns: { id: number; type: ColumnType; formula: string | null }[],
  ): Record<number, string> {
    const cellMap: Record<number, string> = {};
    // A cell whose column is not part of this sheet has no `column`; skip it instead of failing the sheet.
    for (const cell of cells) if (cell.column) cellMap[cell.column.id] = cell.value ?? "";

    const computed: Record<number, string> = {};
    for (const col of columns) computed[col.id] = cellMap[col.id] ?? "";

    const formulaCols = columns.filter(c => c.type === "formula" && c.formula);
    if (formulaCols.length === 0) return computed;

    for (let pass = 0; pass < 5; pass++) {
      let changed = false;
      const numericVals: Record<string, number> = {};
      for (const col of columns) {
        const val = parseFloat(computed[col.id]);
        numericVals[String(col.id)] = isNaN(val) ? 0 : val;
      }
      for (const col of formulaCols) {
        const newVal = String(evalFormula(col.formula!, numericVals));
        if (newVal !== computed[col.id]) { computed[col.id] = newVal; changed = true; }
      }
      if (!changed) break;
    }
    return computed;
  }
}
