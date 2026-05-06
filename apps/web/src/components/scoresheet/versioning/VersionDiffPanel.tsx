// VersionDiffModal.tsx
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { SheetFull } from "../../../models/sheet/SheetFull";
import { SheetVersionSummary } from "../../../models/sheet/SheetVersion";
import { X, Table, Grid, Compare } from "../../icons";
import { Pagination } from "../../shared/Pagination";
import { computeUnifiedChanges } from "../../../helpers/computeTableDiff";
import { Badge, ValuePill } from "./DiffBadge";
import { TabularDiffView } from "./TabularDiffView";

interface VersionDiffModalProps {
  isOpen: boolean;
  onClose: () => void;
  baseVersion: SheetVersionSummary;
  baseSnapshot: SheetFull;
  currentSheet?: SheetFull;
  newerLabel?: string;
}

type ViewMode = "list" | "table";

export function VersionDiffModal({
  isOpen,
  onClose,
  baseVersion,
  baseSnapshot,
  currentSheet,
  newerLabel,
}: VersionDiffModalProps) {
  const [page, setPage] = useState(1);
  const pageSize = 7;
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [isOpen]);

  const changes = useMemo(() => {
    if (!currentSheet) return [];
    return computeUnifiedChanges(baseSnapshot, currentSheet);
  }, [currentSheet, baseSnapshot]);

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

  const resolvedOlderSnapshot = baseSnapshot;
  const resolvedNewerSnapshot = currentSheet!;
  const resolvedOlderLabel = baseVersion.label;
  const resolvedNewerLabel = newerLabel ?? "Trenutna tabela";

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white  rounded-2xl shadow-2xl flex flex-col overflow-hidden">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1 rounded-lg bg-primary-50 text-primary-600 ">
              <Compare size={16} />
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

        {/* ── Scrollable content ── */}
        <div className="flex-1 overflow-y-auto px-5 pb-5 pt-3 space-y-4">
          {/* Summary badges */}
          {!noChanges && (
            <>
              {/* Inline toolbar + badges */}
              <div className="flex items-center justify-between gap-2 pt-3 pb-0 flex-wrap shrink-0">
                {/* Badges group */}
                <div className="flex flex-wrap gap-1">
                  {cellCount > 0 && <Badge label="izmena poena" count={cellCount} color="#0e72e8" />}
                  {rowAddedCount > 0 && <Badge label="novih studenata" count={rowAddedCount} color="#34b870" />}
                  {rowRemovedCount > 0 && <Badge label="uklonjenih studenata" count={rowRemovedCount} color="#ef4444" />}
                  {colCount > 0 && <Badge label="promena kolona" count={colCount} color="#3292f8" />}
                </div>

                {/* View mode toggle */}
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-gray-100">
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
            </>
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
                        <div key={`col-${idx}`} className="flex flex-wrap items-center gap-1.5 px-2 py-1.5 rounded-lg bg-violet-50 border border-violet-200 text-[11px]">
                          <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 bg-violet-100 text-violet-700">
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
                                <span className={`font-semibold font-mono ${change.kind === "added" ? "text-emerald-600" : "text-red-500"}`}>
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