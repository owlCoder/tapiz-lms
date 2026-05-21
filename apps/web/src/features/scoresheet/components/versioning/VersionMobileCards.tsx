import { useTranslation } from "react-i18next";
import { RotateCcw, Trash, Compare } from "../../../../shared/components/icons";
import type { SheetVersionSummary } from "../../../../shared/models/SheetVersion";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Props {
  versions: SheetVersionSummary[];
  restoring: number | null;
  deleting: number | null;
  onRestore: (v: SheetVersionSummary) => void;
  onDelete?: (v: SheetVersionSummary) => void;
  formatDate: (iso: string) => string;
  onVsCurrent?: (v: SheetVersionSummary) => void;
  vsCurrentLoading?: number | null;
  compareBase?: SheetVersionSummary | null;
  onSelectCompareBase?: (v: SheetVersionSummary) => void;
  compareLoading?: number | null;
}

export function VersionMobileCards({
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
  const { t: tc } = useTranslation("common");
  if (versions.length === 0) {
    return (
      <div className="block md:hidden text-center text-gray-400 text-sm py-10">
        {t("versionTable.noVersions")}
      </div>
    );
  }

  return (
    <div className="block md:hidden space-y-2.5">
      {versions.map((v) => {
        const isVsCurrentLoading = vsCurrentLoading === v.id;
        const isCompareLoading = compareLoading === v.id;
        const isCompareBase = compareBase?.id === v.id;

        return (
          <div
            key={v.id}
            className={[
              "p-4 rounded-xl border transition-all duration-150",
              isCompareBase ? "border-violet-300 bg-violet-50 ring-1 ring-violet-200" : "border-gray-200",
            ].join(" ")}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="min-w-0">
                  {isCompareBase && (
                    <span className="inline-block text-[9px] font-bold text-violet-600 bg-violet-100 rounded-full px-1.5 py-0.5 mb-1 uppercase tracking-wide">{t("versionTable.baseLabel")}</span>
                  )}
                  <p className="font-semibold text-gray-800 text-sm truncate">{v.label}</p>
                  <p className="text-xs text-primary-600 mt-0.5">{formatDate(v.createdAt)}</p>
                  {v.createdByName && (
                    <p className="text-xs text-gray-400 mt-0.5">{v.createdByName}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {onSelectCompareBase && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onSelectCompareBase(v); }}
                    disabled={isCompareLoading}
                    className={[
                      "p-2 rounded-lg transition-colors disabled:opacity-50",
                      isCompareBase
                        ? "bg-violet-100 text-violet-600"
                        : compareBase
                          ? "bg-violet-50 hover:bg-violet-100 text-violet-500"
                          : "bg-violet-50 hover:bg-violet-100 text-violet-400",
                    ].join(" ")}
                    title={isCompareBase ? t("versionTable.cancelCompareBase") : compareBase ? t("versionTable.compareWith") : t("versionTable.compareBase")}
                  >
                    {isCompareLoading
                      ? <span className="w-3.5 h-3.5 rounded-full border-2 border-violet-500 border-t-transparent animate-spin block" />
                      : <Compare size={14} />}
                  </button>
                )}
                {onVsCurrent && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onVsCurrent(v); }}
                    disabled={isVsCurrentLoading}
                    className="p-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-500 transition-colors disabled:opacity-50"
                    title={t("versionTable.vsCurrentTitle")}
                  >
                    {isVsCurrentLoading
                      ? <span className="w-3.5 h-3.5 rounded-full border-2 border-amber-500 border-t-transparent animate-spin block" />
                      : <Compare size={14} />}
                  </button>
                )}
                <button
                  onClick={() => onRestore(v)}
                  disabled={restoring === v.id}
                  className="p-2 rounded-lg bg-primary-50 hover:bg-primary-100 text-primary-600 transition-colors disabled:opacity-50"
                  title={t("versionTable.restoreTitle")}
                >
                  {restoring === v.id
                    ? <span className="w-3.5 h-3.5 rounded-full border-2 border-primary-700 border-t-transparent animate-spin block" />
                    : <RotateCcw size={14} />}
                </button>
                {onDelete && (
                  <button
                    onClick={() => onDelete(v)}
                    disabled={deleting === v.id}
                    className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-500 transition-colors disabled:opacity-50"
                    title={tc("common.delete")}
                  >
                    {deleting === v.id
                      ? <span className="w-3.5 h-3.5 rounded-full border-2 border-red-600 border-t-transparent animate-spin block" />
                      : <Trash size={14} />}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
