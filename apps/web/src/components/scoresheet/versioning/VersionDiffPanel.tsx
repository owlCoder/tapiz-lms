// VersionDiffModal.tsx
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { SheetFull } from "../../../models/sheet/SheetFull";
import { SheetVersionSummary } from "../../../models/sheet/SheetVersion";
import { GitCompare, X } from "../../icons";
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

function ValuePill({ value, variant }: { value: string | null; variant: "old" | "new" | "null" }) {
  if (value === null) {
    return <span className="text-[10px] text-gray-400 dark:text-gray-500 italic">prazno</span>;
  }
  if (variant === "old") {
    return (
      <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 line-through break-all max-w-full">
        {value}
      </span>
    );
  }
  return (
    <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-semibold break-all max-w-full">
      {value}
    </span>
  );
}

interface VersionDiffModalProps {
  isOpen: boolean;
  onClose: () => void;
  baseVersion: SheetVersionSummary;
  compareVersion: SheetVersionSummary;
  baseSnapshot: SheetFull;
  compareSnapshot: SheetFull;
  formatDate: (iso: string) => string;
}

export function VersionDiffModal({
  isOpen,
  onClose,
  baseVersion,
  compareVersion,
  baseSnapshot,
  compareSnapshot,
  formatDate,
}: VersionDiffModalProps) {
  const [page, setPage] = useState(1);
  const pageSize = 7;

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [isOpen]);

  const [older, newer, olderV, newerV] = useMemo(() => {
    const baseIsOlder = new Date(baseVersion.createdAt) <= new Date(compareVersion.createdAt);
    return baseIsOlder
      ? [baseSnapshot, compareSnapshot, baseVersion, compareVersion]
      : [compareSnapshot, baseSnapshot, compareVersion, baseVersion];
  }, [baseVersion, compareVersion, baseSnapshot, compareSnapshot]);

  const changes = useMemo(() => computeUnifiedChanges(older, newer), [older, newer]);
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

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl max-h-[85vh] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1 rounded-lg bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400">
              <GitCompare size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">Diff prikaz</h2>
              <p className="text-[10px] text-gray-500 dark:text-gray-400">Promene između dve verzije</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 transition-colors">
            <X size={14} />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Version cards */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { v: olderV, label: "Starija verzija", type: "older" },
              { v: newerV, label: "Novija verzija", type: "newer" },
            ].map(({ v, label, type }) => {
              const isOlder = type === "older";
              const bgColor = isOlder ? "bg-red-50 dark:bg-red-950/30" : "bg-emerald-50 dark:bg-emerald-950/30";
              const borderColor = isOlder ? "border-red-200 dark:border-red-800" : "border-emerald-200 dark:border-emerald-800";
              const textColor = isOlder ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400";
              return (
                <div key={v.id} className={`rounded-lg border p-2 ${bgColor} ${borderColor} overflow-hidden`}>
                  <p className={`text-[9px] font-semibold uppercase tracking-wide ${textColor}`}>{label}</p>
                  <p className="font-bold text-xs text-gray-800 dark:text-gray-100 truncate">{v.label}</p>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">{formatDate(v.createdAt)}</p>
                  {v.createdByName && (
                    <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 flex items-center gap-1">
                      <span className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[8px] font-bold ${bgColor} ${textColor}`}>
                        {v.createdByName[0]}
                      </span>
                      <span className="truncate">{v.createdByName}</span>
                    </p>
                  )}
                </div>
              );
            })}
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

          {/* Changes list */}
          <div className="space-y-2">
            {noChanges ? (
              <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-xl">✓</div>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Nema razlika</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">Ove dve verzije imaju identičan sadržaj.</p>
              </div>
            ) : (
              <>
                {paginatedChanges.map((change, idx) => {
                  if (change.type === "cell") {
                    return (
                      <div key={`cell-${idx}`} className="flex flex-col sm:flex-row sm:items-center gap-2 px-2 py-2 rounded-lg bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/50 flex items-center justify-center text-[9px] font-bold text-primary-700 dark:text-primary-400 shrink-0">
                            {change.studentName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-gray-800 dark:text-gray-200 truncate">
                              {change.studentName}
                              {change.indexNumber && <span className="text-gray-400 dark:text-gray-500 font-normal ml-1 text-[9px]">{change.indexNumber}</span>}
                            </p>
                            <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{change.columnName}</p>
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
                      <div key={`row-${idx}`} className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border ${isAdded ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800" : "bg-red-50/60 dark:bg-red-950/30 border-red-200 dark:border-red-800"}`}>
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isAdded ? "bg-emerald-200 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-400" : "bg-red-200 dark:bg-red-900 text-red-700 dark:text-red-400"}`}>
                          {isAdded ? "+" : "−"}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">
                            {change.studentName}
                            {change.indexNumber && <span className="text-gray-400 dark:text-gray-500 font-normal ml-1 text-[10px]">{change.indexNumber}</span>}
                          </p>
                        </div>
                        <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${isAdded ? "bg-emerald-200 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-400" : "bg-red-200 dark:bg-red-900 text-red-700 dark:text-red-400"}`}>
                          {isAdded ? "Dodat" : "Uklonjen"}
                        </span>
                      </div>
                    );
                  }
                  if (change.type === "col") {
                    return (
                      <div key={`col-${idx}`} className="flex flex-wrap items-center gap-1.5 px-2 py-1.5 rounded-lg bg-violet-50/60 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 text-[11px]">
                        <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 bg-violet-200 dark:bg-violet-900 text-violet-700 dark:text-violet-400">
                          {change.kind === "added" ? "+" : change.kind === "removed" ? "−" : "↔"}
                        </span>
                        <span className="text-gray-700 dark:text-gray-300 break-all">
                          {change.kind === "renamed" ? (
                            <>
                              <span className="text-red-500 dark:text-red-400 font-mono line-through">{change.oldName}</span>
                              <span className="mx-1 text-gray-400">→</span>
                              <span className="text-emerald-700 dark:text-emerald-400 font-mono font-semibold">{change.newName}</span>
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

          {/* Pagination & footer */}
          {!noChanges && totalPages > 1 && (
            <div className="pt-2">
              <Pagination page={page} totalPages={totalPages} onChange={setPage} totalItems={totalChanges} pageSize={pageSize} />
            </div>
          )}
          {!noChanges && (
            <div className="pt-2 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] text-gray-500">
              <p>
                Ukupno <span className="font-semibold text-gray-700 dark:text-gray-300">{totalChanges}</span>{" "}
                {totalChanges === 1 ? "promena" : "promena"}
              </p>
              <p className="truncate">{olderV.label} → {newerV.label}</p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}