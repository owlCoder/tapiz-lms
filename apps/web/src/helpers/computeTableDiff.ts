import { SheetFull } from "../shared/models/SheetFull";
import { UnifiedChange } from "../types/DiffChangeTypes";
import { TableDiffRow } from "../shared/types/tableDiffRole";

export function computeTableDiff(older: SheetFull, newer: SheetFull): {
  columns: Array<{ id: number; name: string; status: "unchanged" | "added" | "removed" | "renamed"; oldName?: string }>;
  rows: TableDiffRow[];
} {
  const oldCols = new Map(older.columns.map(c => [c.id, c]));
  const newCols = new Map(newer.columns.map(c => [c.id, c]));

  const allColIds = [...new Set([...oldCols.keys(), ...newCols.keys()])];
  const columns = allColIds.map(id => {
    const oc = oldCols.get(id);
    const nc = newCols.get(id);
    if (!oc) return { id, name: nc!.name, status: "added" as const };
    if (!nc) return { id, name: oc.name, status: "removed" as const };
    if (oc.name !== nc.name) return { id, name: nc.name, status: "renamed" as const, oldName: oc.name };
    return { id, name: nc.name, status: "unchanged" as const };
  });

  const keyOf = (r: SheetFull["rows"][number]) =>
    r.studentId != null ? `id:${r.studentId}` : `pos:${r.position}`;
  const oldRows = new Map(older.rows.map(r => [keyOf(r), r]));
  const newRows = new Map(newer.rows.map(r => [keyOf(r), r]));

  const allKeys = [...new Set([...oldRows.keys(), ...newRows.keys()])];
  const rows: TableDiffRow[] = allKeys.map(key => {
    const or = oldRows.get(key);
    const nr = newRows.get(key);
    if (!or) {
      const cells: TableDiffRow["cells"] = {};
      allColIds.forEach(id => { cells[id] = { old: null, new: nr!.computedCells[id] ?? null, changed: false }; });
      return { key, studentName: nr!.studentName ?? "—", indexNumber: nr!.indexNumber ?? null, status: "added", cells };
    }
    if (!nr) {
      const cells: TableDiffRow["cells"] = {};
      allColIds.forEach(id => { cells[id] = { old: or.computedCells[id] ?? null, new: null, changed: false }; });
      return { key, studentName: or.studentName ?? "—", indexNumber: or.indexNumber ?? null, status: "removed", cells };
    }
    const cells: TableDiffRow["cells"] = {};
    let hasChange = false;
    allColIds.forEach(id => {
      const norm = (v: string | null | undefined) => (v === "" || v == null ? null : v);
      const ov = norm(or.computedCells[id]);
      const nv = norm(nr.computedCells[id]);
      const changed = ov !== nv;
      if (changed) hasChange = true;
      cells[id] = { old: ov, new: nv, changed };
    });
    return { key, studentName: nr.studentName ?? "—", indexNumber: nr.indexNumber ?? null, status: hasChange ? "changed" : "unchanged", cells };
  });

  return { columns, rows };
}

export function computeUnifiedChanges(older: SheetFull, newer: SheetFull): UnifiedChange[] {
  const changes: UnifiedChange[] = [];
  const oldCols = new Map(older.columns.map(c => [c.id, c]));
  const newCols = new Map(newer.columns.map(c => [c.id, c]));

  for (const [id, col] of oldCols) {
    if (!newCols.has(id)) {
      changes.push({ type: "col", kind: "removed", name: col.name });
    } else {
      const nc = newCols.get(id)!;
      if (nc.name !== col.name) {
        changes.push({ type: "col", kind: "renamed", oldName: col.name, newName: nc.name });
      }
    }
  }
  for (const [id, col] of newCols) {
    if (!oldCols.has(id)) {
      changes.push({ type: "col", kind: "added", name: col.name });
    }
  }

  const keyOf = (r: SheetFull["rows"][number]) =>
    r.studentId != null ? `id:${r.studentId}` : `pos:${r.position}`;
  const oldRows = new Map(older.rows.map(r => [keyOf(r), r]));
  const newRows = new Map(newer.rows.map(r => [keyOf(r), r]));

  for (const [key, row] of oldRows) {
    if (!newRows.has(key)) {
      changes.push({ type: "row", kind: "removed", studentName: row.studentName ?? "—", indexNumber: row.indexNumber });
    }
  }
  for (const [key, row] of newRows) {
    if (!oldRows.has(key)) {
      changes.push({ type: "row", kind: "added", studentName: row.studentName ?? "—", indexNumber: row.indexNumber });
    }
  }

  const commonColIds = [...oldCols.keys()].filter(id => newCols.has(id));
  for (const [key, newRow] of newRows) {
    const oldRow = oldRows.get(key);
    if (!oldRow) continue;
    for (const colId of commonColIds) {
      const oldVal = oldRow.computedCells[colId] ?? null;
      const newVal = newRow.computedCells[colId] ?? null;
      const norm = (v: string | null) => (v === "" ? null : v);
      if (norm(oldVal) === norm(newVal)) continue;
      const colName = newCols.get(colId)?.name ?? oldCols.get(colId)?.name ?? `Kolona ${colId}`;
      changes.push({
        type: "cell",
        studentName: newRow.studentName ?? "—",
        indexNumber: newRow.indexNumber ?? null,
        columnName: colName,
        oldValue: norm(oldVal),
        newValue: norm(newVal),
      });
    }
  }
  return changes;
}