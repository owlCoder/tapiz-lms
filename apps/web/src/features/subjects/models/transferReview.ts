import type { SheetFull } from "../../../shared/models/SheetFull";
import { orderedColumns } from "./newYear";

export type CellState = "same" | "different" | "missing" | "none";

export interface ReviewColumn {
  olderId: number;
  newerId: number;
  name: string;
  /** Some compared student already has a value in the newer year. */
  used: boolean;
}

export interface ReviewCell {
  older: string;
  newer: string;
  state: CellState;
}

export interface ReviewRow {
  studentId: number;
  name: string;
  index: string;
  cells: ReviewCell[];
}

/** Points are stored as text, so "7,5" and "7.50" must count as the same. */
function sameValue(a: string, b: string) {
  if (a.trim() === b.trim()) return true;
  const [x, y] = [a, b].map((value) => Number(value.trim().replace(",", ".")));
  return a.trim() !== "" && b.trim() !== "" && x === y;
}

export function cellState(older: string, newer: string): CellState {
  if (older.trim() === "") return "none";
  if (newer.trim() === "") return "missing";
  return sameValue(older, newer) ? "same" : "different";
}

/**
 * The students who are in both years, column by column. Columns are matched by name and type;
 * formulas are left out, since each year computes its own.
 */
export function compareYears(older: SheetFull, newer: SheetFull): { columns: ReviewColumn[]; rows: ReviewRow[] } {
  const free = orderedColumns(newer).filter((column) => column.type !== "formula");
  const pairs = orderedColumns(older).flatMap((column) => {
    if (column.type === "formula") return [];
    const at = free.findIndex((other) => other.name === column.name && other.type === column.type);
    return at < 0 ? [] : [{ older: column, newer: free.splice(at, 1)[0]! }];
  });
  const olderRows = new Map(older.rows.flatMap((row) => (row.studentId === null ? [] : [[row.studentId, row] as const])));
  const rows = newer.rows.flatMap((row) => {
    const before = row.studentId === null ? undefined : olderRows.get(row.studentId);
    if (!before) return [];
    const cells = pairs.map((pair) => {
      const olderValue = before.computedCells[pair.older.id] ?? "";
      const newerValue = row.computedCells[pair.newer.id] ?? "";
      return { older: olderValue, newer: newerValue, state: cellState(olderValue, newerValue) };
    });
    return [{ studentId: row.studentId!, name: row.studentName ?? "", index: row.indexNumber ?? "", cells }];
  });
  return {
    columns: pairs.map((pair, at) => ({
      olderId: pair.older.id,
      newerId: pair.newer.id,
      name: pair.older.name,
      used: rows.some((row) => row.cells[at]!.newer.trim() !== ""),
    })),
    rows: rows.sort((a, b) => a.index.localeCompare(b.index, undefined, { numeric: true })),
  };
}

/** True when a compared column of the row is not what the older year had. */
export function rowDiffers(row: ReviewRow, shown: readonly number[]) {
  return shown.some((at) => row.cells[at]!.state === "different" || row.cells[at]!.state === "missing");
}
