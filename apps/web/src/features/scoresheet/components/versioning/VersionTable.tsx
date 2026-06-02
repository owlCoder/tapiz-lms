// Desktop table showing saved sheet versions with diff-select and vs-current support.
import React from "react";
import { Trash, Compare } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { DataTable, type Column } from "../../../../shared/components/ui/table";
import type { SheetVersionSummary } from "../../../../shared/models/SheetVersion";
import { Spinner } from "../../../../shared/components/ui/feedback/Spinner";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Props {
  versions: SheetVersionSummary[];
  deleting: number | null;
  /** Optional — when not provided the delete button is hidden */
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
      className: "font-medium text-gray-800 wrap-break-word max-w-50",
      cell: (v) => {
        const isCompareBase = compareBase?.id === v.id;
        return (
          <>
            {isCompareBase && (
              <span className="inline-block text-[9px] font-bold text-violet-600 bg-violet-100 rounded-full px-1.5 py-0.5 mr-1.5 uppercase tracking-wide">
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
          <span className="text-xs text-gray-500">{v.createdByName}</span>
        ) : (
          <span className="text-xs text-gray-300">—</span>
        ),
    },
    {
      id: "createdAt",
      header: t("versionTable.colCreated"),
      cell: (v) => (
        <span className="text-primary-600 text-xs whitespace-nowrap">{formatDate(v.createdAt)}</span>
      ),
    },
  ];

  return (
    <div className="hidden md:block overflow-x-auto rounded-xl">
      <DataTable<SheetVersionSummary>
        data={versions}
        columns={columns}
        rowKey={(v) => String(v.id)}
        emptyState={<span className="text-gray-400 text-sm">{t("versionTable.noVersions")}</span>}
        rowActions={(v) => {
          const isVsCurrentLoading = vsCurrentLoading === v.id;
          const isCompareLoading = compareLoading === v.id;
          const isCompareBase = compareBase?.id === v.id;

          return (
            <div className="flex items-center justify-end gap-1">
              {onSelectCompareBase && (
                <button
                  type="button"
                  onClick={(e: React.MouseEvent) => { e.stopPropagation(); onSelectCompareBase(v); }}
                  disabled={isCompareLoading}
                  className={[
                    "p-1.5 rounded-md transition-colors disabled:opacity-40",
                    compareBase && !isCompareBase
                      ? "text-violet-600 hover:bg-violet-50 font-semibold"
                      : isCompareBase
                        ? "text-violet-600 bg-violet-100"
                        : "text-violet-400 hover:bg-violet-50",
                  ].join(" ")}
                  title={
                    isCompareBase
                      ? t("versionTable.cancelCompareBase")
                      : compareBase
                        ? t("versionTable.compareWith")
                        : t("versionTable.compareBase")
                  }
                >
                  {isCompareLoading
                    ? <Spinner color="border-violet-700" />
                    : <Compare size={12} />}
                </button>
              )}
              {onVsCurrent && (
                <button
                  type="button"
                  onClick={(e: React.MouseEvent) => { e.stopPropagation(); onVsCurrent(v); }}
                  disabled={isVsCurrentLoading}
                  className="p-1.5 rounded-md text-amber-500 hover:bg-amber-50 transition-colors disabled:opacity-40"
                  title={t("versionTable.vsCurrentTitle")}
                >
                  {isVsCurrentLoading
                    ? <Spinner color="border-amber-700" />
                    : <Compare size={12} />}
                </button>
              )}
              {onDelete && (
                <Button
                  variant="outline-danger"
                  onClick={() => onDelete(v)}
                  disabled={deleting === v.id}
                  className="gap-1! text-xs! px-2.5! py-1.5! border-0!"
                  title={t("versionTable.deleteTitle")}
                >
                  {deleting === v.id
                    ? <Spinner color="border-red-700" />
                    : <Trash size={13} />}
                </Button>
              )}
            </div>
          );
        }}
      />
    </div>
  );
}
