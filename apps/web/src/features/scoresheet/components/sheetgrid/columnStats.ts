import { numVal } from "../../../../utils/scoreSheet";
import type { Column } from "../../../../shared/models/Column";
import type { SheetRow } from "../../../../shared/models/SheetRow";

export interface ColumnStats {
  average: number | null;
  filled: number;
}

/** Average of the numbers entered in a column; text columns and empty cells are left out. */
export function columnStats(column: Column, rows: SheetRow[]): ColumnStats {
  if (column.type === "text") return { average: null, filled: 0 };
  let sum = 0;
  let filled = 0;
  for (const row of rows) {
    const value = numVal(row.computedCells[column.id] ?? "");
    if (!Number.isFinite(value)) continue;
    sum += value;
    filled += 1;
  }
  return { average: filled ? sum / filled : null, filled };
}
