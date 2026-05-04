// VersionDiffModal.tsx
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { SheetFull } from "../../../models/sheet/SheetFull";
import { SheetVersionSummary } from "../../../models/sheet/SheetVersion";
import { GitCompare, X, Table, Grid, Compare, ArrowRight } from "../../icons";
import { Pagination } from "../../shared/Pagination";

type CellChange = {
  type: "cell";
  studentName: string;
  indexNumber: string | null;
  columnName: string;
  oldValue: string | null;
  newValue: string | null;
};

type RowChange =
  | { type: "row"; kind: "added"; studentName: string; indexNumber: string | null }
  | { type: "row"; kind: "removed"; studentName: string; indexNumber: string | null };

type ColChange =
  | { type: "col"; kind: "added"; name: string }
  | { type: "col"; kind: "removed"; name: string }
  | { type: "col"; kind: "renamed"; oldName: string; newName: string };

type UnifiedChange = CellChange | RowChange | ColChange;

function computeUnifiedChanges(older: SheetFull, newer: SheetFull): UnifiedChange[] {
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

// ── Tabular diff helpers ─────────────────────────────────────────────────────

interface TableDiffRow {
  key: string;
  studentName: string;
  indexNumber: string | null;
  status: "unchanged" | "changed" | "added" | "removed";
  cells: Record<string, { old: string | null; new: string | null; changed: boolean }>;
}

function computeTableDiff(older: SheetFull, newer: SheetFull): {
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

// ── Sub-components ──────────────────────────────────────────────────────────

function Badge({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap"
      style={{ background: `${color}18`, color }}
    >
      <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[9px] font-bold shrink-0" style={{ background: `${color}30` }}>
        {count}
      </span>
      {label}
    </span>
  );
}

function ValuePill({ value, variant }: { value: string | null; variant: "old" | "new" }) {
  if (value === null) {
    return <span className="text-[10px] text-gray-400 italic">prazno</span>;
  }
  if (variant === "old") {
    return (
      <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-red-50 text-red-600 line-through break-all max-w-full">
        {value}
      </span>
    );
  }
  return (
    <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700 font-semibold break-all max-w-full">
      {value}
    </span>
  );
}

// ── Tabular view ─────────────────────────────────────────────────────────────

function TabularDiffView({ older, newer, olderLabel, newerLabel }: {
  older: SheetFull;
  newer: SheetFull;
  olderLabel: string;
  newerLabel: string;
}) {
  const [showOnlyChanged, setShowOnlyChanged] = useState(false);
  const { columns, rows } = useMemo(() => computeTableDiff(older, newer), [older, newer]);

  const filteredRows = showOnlyChanged
    ? rows.filter(r => r.status !== "unchanged")
    : rows;

  const changedCount = rows.filter(r => r.status !== "unchanged").length;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-[11px] text-gray-500">
          Tabelarni prikaz razlika • {rows.length} redova, {columns.length} kolona
        </p>
        <label className="flex items-center gap-1.5 cursor-pointer select-none" onClick={() => setShowOnlyChanged(v => !v)}>
          <div
            className={[
              "w-8 h-4 rounded-full transition-colors duration-200 relative shrink-0",
              showOnlyChanged ? "bg-primary-500" : "bg-gray-200",
            ].join(" ")}
          >
            <span className={[
              "absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform duration-200",
              showOnlyChanged ? "translate-x-4" : "translate-x-0.5",
            ].join(" ")} />
          </div>
          <span className="text-[10px] text-gray-600 whitespace-nowrap">
            Samo promene ({changedCount})
          </span>
        </label>
      </div>

      {/* Scrollable table */}
      <div className="overflow-auto rounded-xl border border-gray-200 max-h-[50vh]">
        <table className="w-full text-[11px] border-collapse min-w-max">
          <thead className="sticky top-0 z-10">
            <tr className="bg-gray-50">
              <th className="text-left px-3 py-2 text-[10px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200 whitespace-nowrap sticky left-0 z-20 bg-gray-50 min-w-30">
                Student
              </th>
              {columns.map(col => (
                <th
                  key={col.id}
                  className={[
                    "px-3 py-2 text-[10px] font-semibold uppercase tracking-wider border-b border-gray-200 whitespace-nowrap text-center min-w-22.5",
                    col.status === "added" ? "text-emerald-600 bg-emerald-50/60" :
                      col.status === "removed" ? "text-red-500 bg-red-50/60" :
                        col.status === "renamed" ? "text-violet-600 bg-violet-50/60" :
                          "text-gray-400",
                  ].join(" ")}
                >
                  {col.status === "renamed" ? (
                    <span title={`Preimenovano iz: ${col.oldName}`}>
                      <span className="line-through text-red-400 mr-1">{col.oldName}</span>
                      {col.name}
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-1">
                      {col.status === "added" && <span className="text-emerald-500">+</span>}
                      {col.status === "removed" && <span className="text-red-400">−</span>}
                      {col.name}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="text-center py-8 text-gray-400 text-xs">
                  Nema promena za prikazivanje
                </td>
              </tr>
            ) : filteredRows.map(row => {
              const rowBg =
                row.status === "added" ? "bg-emerald-50/40" :
                  row.status === "removed" ? "bg-red-50/40" :
                    row.status === "changed" ? "bg-blue-50/30" :
                      "bg-white ";

              return (
                <tr key={row.key} className={rowBg}>
                  <td className={["px-3 py-2 sticky left-0 z-10 border-r border-gray-100", rowBg].join(" ")}>
                    <div className="flex items-center gap-1.5">
                      {row.status === "added" && (
                        <span className="w-3.5 h-3.5 rounded-full bg-emerald-200 text-emerald-700 text-[8px] font-bold flex items-center justify-center shrink-0">+</span>
                      )}
                      {row.status === "removed" && (
                        <span className="w-3.5 h-3.5 rounded-full bg-red-200 text-red-700 text-[8px] font-bold flex items-center justify-center shrink-0">−</span>
                      )}
                      <div>
                        <p className="font-medium text-gray-800 whitespace-nowrap">{row.studentName}</p>
                        {row.indexNumber && <p className="text-[9px] text-gray-400">{row.indexNumber}</p>}
                      </div>
                    </div>
                  </td>
                  {columns.map(col => {
                    const cell = row.cells[col.id];
                    const isAdded = row.status === "added";
                    const isRemoved = row.status === "removed";

                    if (!cell) {
                      return <td key={col.id} className="px-3 py-2 text-center text-gray-300">—</td>;
                    }

                    if (isAdded) {
                      return (
                        <td key={col.id} className="px-3 py-2 text-center">
                          {cell.new != null ? (
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700">
                              {cell.new}
                            </span>
                          ) : <span className="text-gray-300 text-[10px]">—</span>}
                        </td>
                      );
                    }

                    if (isRemoved) {
                      return (
                        <td key={col.id} className="px-3 py-2 text-center">
                          {cell.old != null ? (
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-red-50 text-red-500 line-through">
                              {cell.old}
                            </span>
                          ) : <span className="text-gray-300 text-[10px]">—</span>}
                        </td>
                      );
                    }

                    if (cell.changed) {
                      return (
                        <td key={col.id} className="px-3 py-2 text-center">
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-red-50 text-red-500 line-through whitespace-nowrap">
                              {cell.old ?? "—"}
                            </span>
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700 font-semibold whitespace-nowrap">
                              {cell.new ?? "—"}
                            </span>
                          </div>
                        </td>
                      );
                    }

                    return (
                      <td key={col.id} className="px-3 py-2 text-center text-gray-500 font-mono text-[10px]">
                        {cell.new ?? <span className="text-gray-300">—</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-[10px] text-gray-500 pt-1">
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-100 border border-emerald-300" /> Dodato</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-100 border border-red-300" /> Uklonjeno</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-blue-100 border border-blue-300" /> Izmenjeno</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-white  border border-gray-200" /> Nepromenjeno</span>
        <span className="ml-auto text-gray-400">{olderLabel} → {newerLabel}</span>
      </div>
    </div>
  );
}

// ── Main modal ────────────────────────────────────────────────────────────────

interface VersionDiffModalProps {
  isOpen: boolean;
  onClose: () => void;
  baseVersion: SheetVersionSummary;
  compareVersion: SheetVersionSummary;
  baseSnapshot: SheetFull;
  compareSnapshot: SheetFull;
  formatDate: (iso: string) => string;
  currentSheet?: SheetFull;
}

type DiffMode = "version-vs-version" | "version-vs-current";
type ViewMode = "list" | "table";

export function VersionDiffModal({
  isOpen,
  onClose,
  baseVersion,
  compareVersion,
  baseSnapshot,
  compareSnapshot,
  formatDate,
  currentSheet,
}: VersionDiffModalProps) {
  const [page, setPage] = useState(1);
  const pageSize = 7;
  const [diffMode, setDiffMode] = useState<DiffMode>("version-vs-current");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [currentCompareTarget, setCurrentCompareTarget] = useState<"base" | "compare">("base");

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [isOpen]);

  const [older, newer, olderV, newerV] = useMemo(() => {
    const baseIsOlder = new Date(baseVersion.createdAt) <= new Date(compareVersion.createdAt);
    return baseIsOlder
      ? [baseSnapshot, compareSnapshot, baseVersion, compareVersion]
      : [compareSnapshot, baseSnapshot, compareVersion, baseVersion];
  }, [baseVersion, compareVersion, baseSnapshot, compareSnapshot]);

  const currentTargetSnapshot = currentCompareTarget === "base" ? baseSnapshot : compareSnapshot;
  const currentTargetVersion = currentCompareTarget === "base" ? baseVersion : compareVersion;

  const changes = useMemo(() => {
    if (diffMode === "version-vs-version") return computeUnifiedChanges(older, newer);
    if (!currentSheet) return [];
    return computeUnifiedChanges(currentTargetSnapshot, currentSheet);
  }, [diffMode, older, newer, currentSheet, currentTargetSnapshot]);

  //useEffect(() => { setPage(1); }, [changes]);

  const totalChanges = changes.length;
  const totalPages = Math.ceil(totalChanges / pageSize);
  const paginatedChanges = useMemo(() => {
    const start = (page - 1) * pageSize;
    return changes.slice(start, start + pageSize);
  }, [changes, page, pageSize]);

  const noChanges = totalChanges === 0;
  const cellCount = changes.filter(c => c.type === "cell").length;
  const rowAddedCount = changes.filter(c => c.type === "row" && c.kind === "added").length;
  const rowRemovedCount = changes.filter(c => c.type === "row" && c.kind === "removed").length;
  const colCount = changes.filter(c => c.type === "col").length;

  const resolvedOlderSnapshot = diffMode === "version-vs-version" ? older : currentTargetSnapshot;
  const resolvedNewerSnapshot = diffMode === "version-vs-version" ? newer : currentSheet!;
  const resolvedOlderLabel = diffMode === "version-vs-version" ? olderV.label : currentTargetVersion.label;
  const resolvedNewerLabel = diffMode === "version-vs-version" ? newerV.label : "Trenutna tabela";

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white  rounded-2xl shadow-2xl flex flex-col overflow-hidden">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1 rounded-lg bg-primary-50 text-primary-600 ">
              <GitCompare size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-800">Uporedni prikaz izmena</h2>
              <p className="text-[10px] text-gray-500">Promene između verzija tabele</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
            <X size={14} />
          </button>
        </div>

        {/* ── Mode + View toolbar ── */}
        <div className="flex items-center gap-1 px-5 pt-3 pb-0 shrink-0 flex-wrap">
          {/* Diff mode tabs */}
          <button
            onClick={() => setDiffMode("version-vs-version")}
            className={[
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5",
              diffMode === "version-vs-version"
                ? "bg-primary-200/40 border border-primary-200 text-primary-700"
                : "text-gray-500 hover:bg-gray-100",
            ].join(" ")}
          >
            <ArrowRight />
            Verzionisani pregled
          </button>
          {currentSheet && (
            <button
              onClick={() => setDiffMode("version-vs-current")}
              className={[
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5",
                diffMode === "version-vs-current"
                  ? "bg-primary-200/40 border border-primary-200 text-primary-700"
                  : "text-gray-500 hover:bg-gray-100",
              ].join(" ")}
            >
              <Compare />
              Aktuelne promene
            </button>
          )}

          {/* View mode toggle (right side) */}
          <div className="ml-auto flex items-center gap-1 p-0.5 rounded-lg bg-gray-100">
            <button
              onClick={() => setViewMode("list")}
              title="Lista promena"
              className={[
                "p-1.5 rounded-md transition-colors",
                viewMode === "list" ? "bg-white shadow-sm text-primary-600" : "text-gray-400 hover:text-gray-600",
              ].join(" ")}
            >
              <Grid size={13} />
            </button>
            <button
              onClick={() => setViewMode("table")}
              title="Tabelarni prikaz"
              className={[
                "p-1.5 rounded-md transition-colors",
                viewMode === "table" ? "bg-white shadow-sm text-primary-600" : "text-gray-400 hover:text-gray-600",
              ].join(" ")}
            >
              <Table size={13} />
            </button>
          </div>
        </div>

        {/* ── Scrollable content ── */}
        <div className="flex-1 overflow-y-auto px-5 pb-5 pt-3 space-y-4">

          {/* Version-vs-current: version selector */}
          {diffMode === "version-vs-current" && currentSheet && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 border border-blue-200 flex-wrap">
              <span className="text-[11px] text-primary-700 font-medium shrink-0">Verzija za poređenje:</span>
              <div className="flex gap-1.5">
                {([
                  { key: "base" as const, label: baseVersion.label },
                  { key: "compare" as const, label: compareVersion.label },
                ]).map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => setCurrentCompareTarget(opt.key)}
                    className={[
                      "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border",
                      currentCompareTarget === opt.key
                        ? "bg-primary-200 border-primary-300 text-primary-400"
                        : "bg-white border-primary-200 text-primary-600 hover:bg-primary-50",
                    ].join(" ")}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-amber-600 ml-auto shrink-0 hidden sm:block">
                Trenutna tabela
              </span>
            </div>
          )}

          {/* Version header cards */}
          <div className="grid grid-cols-2 gap-2">
            {diffMode === "version-vs-version" ? (
              ([
                { v: olderV, label: "Starija verzija", isOlder: true },
                { v: newerV, label: "Novija verzija", isOlder: false },
              ] as const).map(({ v, label, isOlder }) => (
                <div key={v.id} className={[
                  "rounded-lg border p-2 overflow-hidden",
                  isOlder ? "bg-red-50 border-red-200" : "bg-emerald-50 border-emerald-200",
                ].join(" ")}>
                  <p className={`text-[9px] font-semibold uppercase tracking-wide ${isOlder ? "text-red-700" : "text-emerald-700"}`}>{label}</p>
                  <p className="font-bold text-xs text-gray-800 truncate">{v.label}</p>
                  <p className="text-[10px] text-gray-500 mt-1">{formatDate(v.createdAt)}</p>
                  {v.createdByName && <p className="text-[10px] text-gray-400 mt-1 truncate">{v.createdByName}</p>}
                </div>
              ))
            ) : (
              <>
                <div className="rounded-lg border p-2 overflow-hidden bg-primary-50 border-primary-200">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-primary-700">Verzija</p>
                  <p className="font-bold text-xs text-gray-800 truncate">{currentTargetVersion.label}</p>
                  <p className="text-[10px] text-gray-600 mt-1">{formatDate(currentTargetVersion.createdAt)}</p>
                </div>
                <div className="rounded-lg border p-2 overflow-hidden bg-amber-50 border-amber-200">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-amber-700">Trenutna tabela</p>
                  <p className="font-bold text-xs text-gray-800 truncate">{currentSheet?.name ?? "—"}</p>
                  <p className="text-[10px] text-gray-600 mt-1">Aktuelno stanje</p>
                </div>
              </>
            )}
          </div>

          {/* Summary badges */}
          {!noChanges && (
            <div className="flex flex-wrap gap-1">
              {cellCount > 0 && <Badge label="izmena poena" count={cellCount} color="#0e72e8" />}
              {rowAddedCount > 0 && <Badge label="novih studenata" count={rowAddedCount} color="#16a34a" />}
              {rowRemovedCount > 0 && <Badge label="uklonjenih studenata" count={rowRemovedCount} color="#ef4444" />}
              {colCount > 0 && <Badge label="promena kolona" count={colCount} color="#7c3aed" />}
            </div>
          )}

          {/* ── List view ── */}
          {viewMode === "list" && (
            <div className="space-y-2">
              {noChanges ? (
                <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-emerald-700 flex items-center justify-center text-xl text-white">✓</div>
                  <p className="text-sm font-semibold text-emerald-700">Nema razlika</p>
                  <p className="text-xs text-gray-400">Obe verzije imaju identičan sadržaj</p>
                </div>
              ) : (
                <>
                  {paginatedChanges.map((change, idx) => {
                    if (change.type === "cell") {
                      return (
                        <div key={`cell-${idx}`} className="flex flex-col sm:flex-row sm:items-center gap-2 px-2 py-2 rounded-lg bg-blue-50/60 border border-blue-100">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center text-[9px] font-bold text-primary-700 shrink-0">
                              {change.studentName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold text-gray-800 truncate">
                                {change.studentName}
                                {change.indexNumber && <span className="text-gray-400 font-normal ml-1 text-[9px]">{change.indexNumber}</span>}
                              </p>
                              <p className="text-[10px] text-gray-500 truncate">{change.columnName}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <ValuePill value={change.oldValue} variant="old" />
                            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" className="text-gray-400">
                              <path d="M3 7h8M8 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <ValuePill value={change.newValue} variant="new" />
                          </div>
                        </div>
                      );
                    }
                    if (change.type === "row") {
                      const isAdded = change.kind === "added";
                      return (
                        <div key={`row-${idx}`} className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border ${isAdded ? "bg-emerald-50/60 border-emerald-200" : "bg-red-50/60 border-red-200"}`}>
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isAdded ? "bg-emerald-200 text-emerald-700" : "bg-red-200 text-red-700"}`}>
                            {isAdded ? "+" : "−"}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-gray-800 truncate">
                              {change.studentName}
                              {change.indexNumber && <span className="text-gray-400 font-normal ml-1 text-[10px]">{change.indexNumber}</span>}
                            </p>
                          </div>
                          <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${isAdded ? "bg-emerald-200 text-emerald-700" : "bg-red-200 text-red-700"}`}>
                            {isAdded ? "Dodat" : "Uklonjen"}
                          </span>
                        </div>
                      );
                    }
                    if (change.type === "col") {
                      return (
                        <div key={`col-${idx}`} className="flex flex-wrap items-center gap-1.5 px-2 py-1.5 rounded-lg bg-violet-50/60 border border-violet-200 text-[11px]">
                          <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 bg-violet-200 text-violet-700">
                            {change.kind === "added" ? "+" : change.kind === "removed" ? "−" : "↔"}
                          </span>
                          <span className="text-gray-700 break-all">
                            {change.kind === "renamed" ? (
                              <>
                                <span className="text-red-500 font-mono line-through">{change.oldName}</span>
                                <span className="mx-1 text-gray-400">→</span>
                                <span className="text-emerald-700 font-mono font-semibold">{change.newName}</span>
                              </>
                            ) : (
                              <>
                                Kolona{" "}
                                <span className="font-semibold font-mono" style={{ color: change.kind === "added" ? "#16a34a" : "#ef4444" }}>
                                  {change.name}
                                </span>{" "}
                                {change.kind === "added" ? "dodata" : "uklonjena"}
                              </>
                            )}
                          </span>
                        </div>
                      );
                    }
                    return null;
                  })}
                </>
              )}
            </div>
          )}

          {/* ── Table view ── */}
          {viewMode === "table" && (
            <TabularDiffView
              older={resolvedOlderSnapshot}
              newer={resolvedNewerSnapshot}
              olderLabel={resolvedOlderLabel}
              newerLabel={resolvedNewerLabel}
            />
          )}

          {/* Pagination & footer (list mode) */}
          {viewMode === "list" && !noChanges && totalPages > 1 && (
            <div className="pt-2">
              <Pagination page={page} totalPages={totalPages} onChange={setPage} totalItems={totalChanges} pageSize={pageSize} />
            </div>
          )}
          {viewMode === "list" && !noChanges && (
            <div className="pt-2 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] text-gray-500">
              <p>
                Ukupno <span className="font-semibold text-gray-700">{totalChanges}</span>{" "}
                {totalChanges === 1 ? "promena" : "promena"}
              </p>
              <p className="truncate">{resolvedOlderLabel} → {resolvedNewerLabel}</p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
