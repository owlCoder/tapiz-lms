// VersionDiffModal.tsx
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { SheetVersionSummary } from "../../../../shared/models/SheetVersion";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { computeUnifiedChanges } from "../../../../helpers/computeTableDiff";
import type { UnifiedChange } from "../../../../types/DiffChangeTypes";
import { TabularDiffView } from "./TabularDiffView";
import { VersionDiffModalHeader } from "./VersionDiffModalHeader";
import { VersionDiffToolbar } from "./VersionDiffToolbar";
import { VersionDiffListView } from "./VersionDiffListView";
import { useNamespace } from "../../../../i18n/useNamespace";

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
  const { t } = useNamespace("scoresheet");
  const [page, setPage] = useState(1);
  const pageSize = 7;
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [isOpen]);

  const changes = useMemo<UnifiedChange[]>(() => {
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
  const { cellCount, rowAddedCount, rowRemovedCount, colCount } = useMemo(
    () =>
      changes.reduce(
        (acc, change) => {
          if (change.type === "cell") acc.cellCount += 1;
          if (change.type === "row" && change.kind === "added") acc.rowAddedCount += 1;
          if (change.type === "row" && change.kind === "removed") acc.rowRemovedCount += 1;
          if (change.type === "col") acc.colCount += 1;
          return acc;
        },
        { cellCount: 0, rowAddedCount: 0, rowRemovedCount: 0, colCount: 0 }
      ),
    [changes]
  );

  const resolvedOlderSnapshot = baseSnapshot;
  const resolvedNewerSnapshot = currentSheet!;
  const resolvedOlderLabel = baseVersion.label;
  const resolvedNewerLabel = newerLabel ?? "Trenutna tabela";

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-300 flex items-center justify-center p-4 backdrop-blur-sm" style={{ background: "color-mix(in srgb, var(--color-ink-000) 58%, transparent)" }} onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={t("diff.title")} className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border/65 bg-ink-200 shadow-(--tapiz-shadow-lg) animate-scale-in">
        <VersionDiffModalHeader title={t("diff.title")} subtitle={t("diff.subtitle")} onClose={onClose} />

        {/* -- Scrollable content -- */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-5 pt-3">
          {/* Summary badges */}
          {!noChanges && (
            <VersionDiffToolbar
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              cellCount={cellCount}
              rowAddedCount={rowAddedCount}
              rowRemovedCount={rowRemovedCount}
              colCount={colCount}
              badgeCellsLabel={t("diff.badgeCells")}
              badgeRowAddedLabel={t("diff.badgeRowAdded")}
              badgeRowRemovedLabel={t("diff.badgeRowRemoved")}
              badgeColsLabel={t("diff.badgeCols")}
              listViewTitle={t("diff.listViewTitle")}
              tableViewTitle={t("diff.tableViewTitle")}
            />
          )}

          {/* -- List view -- */}
          {viewMode === "list" && (
            <VersionDiffListView
              changes={paginatedChanges}
              noChangesLabel={t("diff.noChanges")}
              identicalContentLabel={t("diff.identicalContent")}
              rowAddedLabel={t("diff.rowAdded")}
              rowRemovedLabel={t("diff.rowRemoved")}
              colAddedLabel={(name) => t("diff.colAdded", { name })}
              colRemovedLabel={(name) => t("diff.colRemoved", { name })}
            />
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
            <div className="flex flex-col justify-between gap-1 border-t border-border pt-2 text-[10px] text-txt-4 sm:flex-row sm:items-center">
              <p>
                Ukupno <span className="font-semibold text-txt-2">{totalChanges}</span> promena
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
