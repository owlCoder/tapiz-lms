import { useTranslation } from "react-i18next";
import { Trash, Compare, GitCompare } from "@tapizlabs/ui";
import type { SheetVersionSummary } from "../../../../shared/models/SheetVersion";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Props {
  versions: SheetVersionSummary[];
  deleting: number | null;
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
  const { t: tc } = useTranslation("common");
  if (versions.length === 0) {
    return (
      <div className="block md:hidden text-center text-txt-3 text-sm py-10">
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
              isCompareBase ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) ring-1 ring-(--tapiz-selected-border)" : "border-border/60",
            ].join(" ")}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="min-w-0">
                  {isCompareBase && (
                    <span className="inline-block text-2xs font-bold text-txt-2 bg-(--tapiz-bg-surface-muted) rounded-full px-1.5 py-0.5 mb-1">{t("versionTable.baseLabel")}</span>
                  )}
                  <p className="font-semibold text-txt-1 text-sm truncate">{v.label}</p>
                  <p className="text-xs text-primary-300 mt-0.5">{formatDate(v.createdAt)}</p>
                  {v.createdByName && (
                    <p className="text-xs text-txt-3 mt-0.5">{v.createdByName}</p>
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
                        ? "bg-(--tapiz-bg-surface-muted) text-txt-2"
                        : compareBase
                          ? "bg-(--tapiz-bg-surface-muted) hover:bg-(--tapiz-bg-surface-muted) text-txt-2/80"
                          : "bg-(--tapiz-bg-surface-muted) hover:bg-(--tapiz-bg-surface-muted) text-txt-2/60",
                    ].join(" ")}
                    title={isCompareBase ? t("versionTable.cancelCompareBase") : compareBase ? t("versionTable.compareWith") : t("versionTable.compareBase")}
                  >
                    {isCompareLoading
                      ? <span className="w-3.5 h-3.5 rounded-full border-2 border-primary-300 border-t-transparent animate-spin block" />
                      : <Compare size={14} />}
                  </button>
                )}
                {onVsCurrent && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onVsCurrent(v); }}
                    disabled={isVsCurrentLoading}
                    className="p-2 rounded-lg bg-signal-400/10 hover:bg-signal-400/20 text-signal-400 transition-colors disabled:opacity-50"
                    title={t("versionTable.vsCurrentTitle")}
                  >
                    {isVsCurrentLoading
                      ? <span className="w-3.5 h-3.5 rounded-full border-2 border-signal-400 border-t-transparent animate-spin block" />
                      : <GitCompare size={14} />}
                  </button>
                )}
                {onDelete && (
                  <button
                    onClick={() => onDelete(v)}
                    disabled={deleting === v.id}
                    className="p-2 rounded-lg bg-warn/10 hover:bg-warn/20 text-warn transition-colors disabled:opacity-50"
                    title={tc("common.delete")}
                  >
                    {deleting === v.id
                      ? <span className="w-3.5 h-3.5 rounded-full border-2 border-warn border-t-transparent animate-spin block" />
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

