// Desktop table showing saved sheet versions with diff-select and vs-current support.
import React from "react";
import { Trash, Compare, GitCompare } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { DataTable, type Column } from "@tapizlabs/ui";
import type { SheetVersionSummary } from "../../../../shared/models/SheetVersion";
import { Spinner } from "@tapizlabs/ui";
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
              <span className="inline-block text-[11px] font-bold text-primary-300 bg-primary-300/12 rounded-full px-1.5 py-0.5 mr-1.5">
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
                <button
                  type="button"
                  onClick={(e: React.MouseEvent) => { e.stopPropagation(); onSelectCompareBase(v); }}
                  disabled={isCompareLoading}
                  className={[
                    "p-1.5 rounded-md transition-colors disabled:opacity-40",
                    compareBase && !isCompareBase
                      ? "text-primary-300 hover:bg-primary-300/8 font-semibold"
                      : isCompareBase
                        ? "text-primary-300 bg-primary-300/15"
                        : "text-primary-300/60 hover:bg-primary-300/8",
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
                    ? <Spinner color="border-primary-300" />
                    : <Compare size={12} />}
                </button>
              )}
              {onVsCurrent && (
                <button
                  type="button"
                  onClick={(e: React.MouseEvent) => { e.stopPropagation(); onVsCurrent(v); }}
                  disabled={isVsCurrentLoading}
                  className="p-1.5 rounded-md text-signal-400 hover:bg-signal-400/10 transition-colors disabled:opacity-40"
                  title={t("versionTable.vsCurrentTitle")}
                >
                  {isVsCurrentLoading
                    ? <Spinner color="border-signal-400" />
                    : <GitCompare size={12} />}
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
                    ? <Spinner color="border-warn" />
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

