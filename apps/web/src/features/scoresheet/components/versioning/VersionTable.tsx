// Desktop table showing saved sheet versions with diff-select and vs-current support.
import { Trash, Compare, GitCompare } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { DataTable, type Column } from "@tapizlabs/ui";
import type { SheetVersionSummary } from "../../../../shared/models/SheetVersion";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Props {
  versions: SheetVersionSummary[];
  deleting: number | null;
  /** Optional - when not provided the delete button is hidden */
  onDelete?: (v: SheetVersionSummary) => void;
  formatDate: (iso: string) => string;
  /** If provided, shows a "vs Trenutna" quick-compare button per row */
  onVsCurrent?: (v: SheetVersionSummary) => void;
  vsCurrentLoading?: number | null;
  /** Two-version compare mode */
  compareBase?: SheetVersionSummary | null;
  onSelectCompareBase?: (v: SheetVersionSummary) => void;
  compareLoading?: number | null;
}

export function VersionTable({
  versions,
  deleting,
  onDelete,
  formatDate,
  onVsCurrent,
  vsCurrentLoading,
  compareBase,
  onSelectCompareBase,
  compareLoading,
}: Props) {
  const { t } = useNamespace("scoresheet");

  const columns: Column<SheetVersionSummary>[] = [
    {
      id: "label",
      header: t("versionTable.colName"),
      className: "font-medium text-txt-1 wrap-break-word max-w-50",
      cell: (v) => {
        const isCompareBase = compareBase?.id === v.id;
        return (
          <>
            {isCompareBase && (
              <span className="inline-block text-2xs font-bold text-txt-2 bg-(--tapiz-bg-surface-muted) rounded-full px-1.5 py-0.5 mr-1.5">
                {t("versionTable.baseLabel")}
              </span>
            )}
            {v.label}
          </>
        );
      },
    },
    {
      id: "author",
      header: t("versionTable.colAuthor"),
      cell: (v) =>
        v.createdByName ? (
          <span className="text-xs text-txt-2">{v.createdByName}</span>
        ) : (
          <span className="text-xs text-txt-3">-</span>
        ),
    },
    {
      id: "createdAt",
      header: t("versionTable.colCreated"),
      cell: (v) => (
        <span className="text-primary-300 text-xs whitespace-nowrap">{formatDate(v.createdAt)}</span>
      ),
    },
  ];

  return (
    <div className="hidden md:block overflow-x-auto rounded-xl">
      <DataTable<SheetVersionSummary>
        data={versions}
        columns={columns}
        rowKey={(v) => String(v.id)}
        emptyState={<span className="text-txt-3 text-sm">{t("versionTable.noVersions")}</span>}
        rowActions={(v) => {
          const isVsCurrentLoading = vsCurrentLoading === v.id;
          const isCompareLoading = compareLoading === v.id;
          const isCompareBase = compareBase?.id === v.id;

          return (
            <div className="flex items-center justify-end gap-1">
              {onSelectCompareBase && (
                <Button
                  size="xs"
                  iconOnly
                  variant={isCompareBase ? "muted-primary" : "ghost"}
                  icon={<Compare size={13} />}
                  loading={isCompareLoading}
                  onClick={(e) => { e.stopPropagation(); onSelectCompareBase(v); }}
                  title={
                    isCompareBase
                      ? t("versionTable.cancelCompareBase")
                      : compareBase
                        ? t("versionTable.compareWith")
                        : t("versionTable.compareBase")
                  }
                />
              )}
              {onVsCurrent && (
                <Button
                  size="xs"
                  iconOnly
                  variant="ghost"
                  icon={<GitCompare size={13} />}
                  loading={isVsCurrentLoading}
                  onClick={(e) => { e.stopPropagation(); onVsCurrent(v); }}
                  title={t("versionTable.vsCurrentTitle")}
                />
              )}
              {onDelete && (
                <Button
                  size="xs"
                  iconOnly
                  variant="outline-danger"
                  icon={<Trash size={13} />}
                  loading={deleting === v.id}
                  onClick={() => onDelete(v)}
                  title={t("versionTable.deleteTitle")}
                />
              )}
            </div>
          );
        }}
      />
    </div>
  );
}

