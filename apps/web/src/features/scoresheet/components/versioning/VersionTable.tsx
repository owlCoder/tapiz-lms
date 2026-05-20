// Desktop table showing saved sheet versions with diff-select and vs-current support.
import React from "react";
import { RotateCcw, Trash, Compare } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import type { SheetVersionSummary } from "../../../../shared/models/SheetVersion";
import { Spinner } from "../../../../shared/components/ui/feedback/Spinner";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Props {
  versions: SheetVersionSummary[];
  restoring: number | null;
  deleting: number | null;
  onRestore: (v: SheetVersionSummary) => void;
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
  restoring,
  deleting,
  onRestore,
  onDelete,
  formatDate,
  onVsCurrent,
  vsCurrentLoading,
  compareBase,
  onSelectCompareBase,
  compareLoading,
}: Props) {
  const { t } = useNamespace("scoresheet");
  return (
    <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-100">
      <table className="w-full text-sm min-w-full">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{t("versionTable.colName")}</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{t("versionTable.colAuthor")}</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{t("versionTable.colCreated")}</th>
            <th className="text-right px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{t("versionTable.colActions")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {versions.map((v, idx) => {
            const isVsCurrentLoading = vsCurrentLoading === v.id;
            const isCompareLoading = compareLoading === v.id;
            const isCompareBase = compareBase?.id === v.id;

            return (
              <tr
                key={v.id}
                className={[
                  "transition-colors duration-100",
                  isCompareBase ? "bg-violet-50 ring-1 ring-violet-200" : "hover:bg-primary-50/40",
                  !isCompareBase && (idx % 2 === 0 ? "bg-white" : "bg-gray-50/60"),
                ].join(" ")}
              >
                <td className="px-4 py-3 font-medium text-gray-800 wrap-break-word max-w-50">
                  {isCompareBase && (
                    <span className="inline-block text-[9px] font-bold text-violet-600 bg-violet-100 rounded-full px-1.5 py-0.5 mr-1.5 uppercase tracking-wide">{t("versionTable.baseLabel")}</span>
                  )}
                  {v.label}
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">
                  {v.createdByName ?? <span className="text-gray-300">—</span>}
                </td>
                <td className="px-4 py-3 text-primary-600 text-xs whitespace-nowrap">
                  {formatDate(v.createdAt)}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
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
                    <Button
                      variant="outline-secondary"
                      onClick={() => onRestore(v)}
                      disabled={restoring === v.id}
                      className="gap-1! text-xs! px-2.5! py-1.5! border-0!"
                      title={t("versionTable.restoreTitle")}
                    >
                      {restoring === v.id
                        ? <Spinner />
                        : <RotateCcw size={13} />}
                    </Button>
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
                </td>
              </tr>
            );
          })}
          {versions.length === 0 && (
            <tr>
              <td colSpan={4} className="text-center text-gray-400 text-sm py-10">
                {t("versionTable.noVersions")}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}