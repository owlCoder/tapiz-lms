// VersionDiffModal.tsx
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { SheetVersionSummary } from "../../../../shared/models/SheetVersion";
import { X, Table, Grid, Compare } from "../../../../shared/components/icons";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { computeUnifiedChanges } from "../../../../helpers/computeTableDiff";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(2px)" }}>
      <div
        className="relative w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", boxShadow: "0 24px 64px rgba(0,0,0,0.5)" }}
      >

        {/* -- Header -- */}
        <div className="flex items-center justify-between px-5 py-3.5 shrink-0" style={{ borderBottom: "1px solid var(--color-border-hi)" }}>
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1" style={{ background: "rgba(94,231,255,0.1)", border: "1px solid rgba(94,231,255,0.2)", color: "var(--color-primary-400)" }}>
              <Compare size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>Uporedni prikaz izmena</h2>
              <p className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>Promene izmedu verzija tabele</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 transition-colors"
            style={{ color: "var(--color-txt-4)", background: "transparent", border: "1px solid transparent" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "var(--color-ink-400)"; (e.currentTarget as HTMLElement).style.color = "var(--color-txt-1)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "var(--color-txt-4)"; }}
          >
            <X size={14} />
          </button>
        </div>

        {/* -- Scrollable content -- */}
        <div className="flex-1 overflow-y-auto px-5 pb-5 pt-3 space-y-4">
          {/* Summary badges */}
          {!noChanges && (
            <>
              {/* Inline toolbar + badges */}
              <div className="flex items-center justify-between gap-2 pt-3 pb-0 flex-wrap shrink-0">
                {/* Badges group */}
                <div className="flex flex-wrap gap-1">
                  {cellCount > 0 && <Badge label="izmena poena" count={cellCount} color="#38d4f0" />}
                  {rowAddedCount > 0 && <Badge label="novih studenata" count={rowAddedCount} color="#4dd6a3" />}
                  {rowRemovedCount > 0 && <Badge label="uklonjenih studenata" count={rowRemovedCount} color="#ff7a4d" />}
                  {colCount > 0 && <Badge label="promena kolona" count={colCount} color="#a78bfa" />}
                </div>

                {/* View mode toggle */}
                <div className="flex items-center gap-1 p-0.5" style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)" }}>
                  <button
                    onClick={() => setViewMode("list")}
                    title="Lista promena"
                    className="p-1.5 transition-colors"
                    style={viewMode === "list"
                      ? { background: "var(--color-ink-200)", color: "var(--color-primary-400)" }
                      : { background: "transparent", color: "var(--color-txt-4)" }}
                  >
                    <Grid size={13} />
                  </button>
                  <button
                    onClick={() => setViewMode("table")}
                    title="Tabelarni prikaz"
                    className="p-1.5 transition-colors"
                    style={viewMode === "table"
                      ? { background: "var(--color-ink-200)", color: "var(--color-primary-400)" }
                      : { background: "transparent", color: "var(--color-txt-4)" }}
                  >
                    <Table size={13} />
                  </button>
                </div>
              </div>
            </>
          )}


          {/* -- List view -- */}
          {viewMode === "list" && (
            <div className="space-y-2">
              {noChanges ? (
                <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
                  <div className="w-10 h-10 flex items-center justify-center text-xl" style={{ background: "rgba(77,214,163,0.15)", border: "1px solid rgba(77,214,163,0.3)", color: "var(--color-good)" }}>?</div>
                  <p className="text-sm font-semibold" style={{ color: "var(--color-good)" }}>Nema razlika</p>
                  <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>Obe verzije imaju identican sadržaj</p>
                </div>
              ) : (
                <>
                  {paginatedChanges.map((change, idx) => {
                    if (change.type === "cell") {
                      return (
                        <div key={`cell-${idx}`} className="flex flex-col sm:flex-row sm:items-center gap-2 px-2 py-2" style={{ background: "rgba(56,212,240,0.05)", border: "1px solid rgba(56,212,240,0.15)" }}>
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <div className="w-6 h-6 flex items-center justify-center text-[9px] font-bold shrink-0" style={{ background: "rgba(94,231,255,0.12)", color: "var(--color-primary-400)" }}>
                              {change.studentName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold truncate" style={{ color: "var(--color-txt-1)" }}>
                                {change.studentName}
                                {change.indexNumber && <span className="font-normal ml-1 text-[9px]" style={{ color: "var(--color-txt-4)" }}>{change.indexNumber}</span>}
                              </p>
                              <p className="text-[10px] truncate" style={{ color: "var(--color-txt-3)" }}>{change.columnName}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <ValuePill value={change.oldValue} variant="old" />
                            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" style={{ color: "var(--color-txt-4)" }}>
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
                        <div key={`row-${idx}`} className="flex items-center gap-2 px-2 py-1.5" style={isAdded
                          ? { background: "rgba(77,214,163,0.08)", border: "1px solid rgba(77,214,163,0.25)" }
                          : { background: "rgba(255,122,77,0.08)", border: "1px solid rgba(255,122,77,0.25)" }}>
                          <span className="w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0" style={isAdded
                            ? { background: "rgba(77,214,163,0.2)", color: "var(--color-good)" }
                            : { background: "rgba(255,122,77,0.2)", color: "var(--color-warn)" }}>
                            {isAdded ? "+" : "-"}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold truncate" style={{ color: "var(--color-txt-1)" }}>
                              {change.studentName}
                              {change.indexNumber && <span className="font-normal ml-1 text-[10px]" style={{ color: "var(--color-txt-4)" }}>{change.indexNumber}</span>}
                            </p>
                          </div>
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 whitespace-nowrap shrink-0" style={isAdded
                            ? { background: "rgba(77,214,163,0.2)", color: "var(--color-good)" }
                            : { background: "rgba(255,122,77,0.2)", color: "var(--color-warn)" }}>
                            {isAdded ? "Dodat" : "Uklonjen"}
                          </span>
                        </div>
                      );
                    }
                    if (change.type === "col") {
                      return (
                        <div key={`col-${idx}`} className="flex flex-wrap items-center gap-1.5 px-2 py-1.5 text-[11px]" style={{ background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.25)" }}>
                          <span className="w-5 h-5 flex items-center justify-center text-[10px] font-bold shrink-0" style={{ background: "rgba(167,139,250,0.15)", color: "#a78bfa" }}>
                            {change.kind === "added" ? "+" : change.kind === "removed" ? "-" : "?"}
                          </span>
                          <span className="break-all" style={{ color: "var(--color-txt-2)" }}>
                            {change.kind === "renamed" ? (
                              <>
                                <span className="font-mono line-through" style={{ color: "var(--color-warn)" }}>{change.oldName}</span>
                                <span className="mx-1" style={{ color: "var(--color-txt-4)" }}>?</span>
                                <span className="font-mono font-semibold" style={{ color: "var(--color-good)" }}>{change.newName}</span>
                              </>
                            ) : (
                              <>
                                Kolona{" "}
                                <span className="font-semibold font-mono" style={{ color: change.kind === "added" ? "var(--color-good)" : "var(--color-warn)" }}>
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

          {/* -- Table view -- */}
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
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px]" style={{ borderTop: "1px solid var(--color-border)", color: "var(--color-txt-4)" }}>
              <p>
                Ukupno <span className="font-semibold" style={{ color: "var(--color-txt-2)" }}>{totalChanges}</span>{" "}
                {totalChanges === 1 ? "promena" : "promena"}
              </p>
              <p className="truncate">{resolvedOlderLabel} ? {resolvedNewerLabel}</p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}