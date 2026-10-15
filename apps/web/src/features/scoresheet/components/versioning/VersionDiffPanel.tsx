// VersionDiffModal.tsx
import { useEffect, useMemo, useState } from "react";
import { BaseModal, Compare } from "@tapizlabs/ui";
import { SheetFull } from "../../../../shared/models/SheetFull";
import { SheetVersionSummary } from "../../../../shared/models/SheetVersion";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { computeUnifiedChanges } from "../../../../helpers/computeTableDiff";
import type { UnifiedChange } from "../../../../types/DiffChangeTypes";
import { TabularDiffView } from "./TabularDiffView";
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
  const resolvedNewerLabel = newerLabel ?? t("diff.currentSheet");

  const showListFooter = viewMode === "list" && !noChanges;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={t("diff.title")}
      subtitle={t("diff.subtitle")}
      icon={<Compare size={20} />}
      size="2xl"
      footer={showListFooter ? (
        <div className="flex w-full flex-col gap-3">
          {totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} onChange={setPage} totalItems={totalChanges} pageSize={pageSize} />
          )}
          <div className="flex flex-col justify-between gap-1 text-xs text-txt-3 sm:flex-row sm:items-center">
            <p>{t("diff.totalChanges", { total: totalChanges })}</p>
            <p className="truncate">{resolvedOlderLabel} → {resolvedNewerLabel}</p>
          </div>
        </div>
      ) : undefined}
    >
        <div className="space-y-4">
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

        </div>
    </BaseModal>
  );
}
