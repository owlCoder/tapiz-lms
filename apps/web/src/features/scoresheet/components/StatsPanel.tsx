import { useTranslation } from "react-i18next";
import { SheetFull } from "../../../shared/models/SheetFull";
import { useScoreDistribution } from "../hooks";
import { GradeHistogramChart } from "../../analytics";
import { SkeletonCard } from "@tapizlabs/ui";

export function StatsPanel({ sheet }: { sheet: SheetFull }) {
  const { t } = useTranslation("scoresheet");
  const numCols = sheet.columns.filter((c) => c.type !== "text");
  const { data: distribution, isLoading } = useScoreDistribution(sheet.id);

  if (numCols.length === 0)
    return (
      <div className="text-center text-txt-3 py-6 text-sm">
        {t("stats.noNumericCols")}
      </div>
    );

  if (isLoading || !distribution)
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {numCols.map((col) => <SkeletonCard key={col.id} />)}
      </div>
    );

  const formatNumber = (value: number): string => {
    const rounded = Math.round(value * 100) / 100;
    return rounded % 1 === 0 ? rounded.toString() : rounded.toFixed(2);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {distribution.columns.map((col) => {
        if (col.gradedCount === 0) return null;

        return (
          <div key={col.columnId} className="card p-4">
            <div className="flex items-center justify-between mb-3">
              {/* Header with icon, title, and subtitle */}
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-tint-lavender text-sm">
                  123
                </div>
                <div>
                  <h3 className="text-base font-semibold text-txt-1">
                    {col.columnName}
                  </h3>
                  <p className="text-xs text-primary-300 mt-0.5">
                    {t("stats.maxPoints")}: {col.maxPoints ?? t("stats.noMax")}
                  </p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="text-center p-2 bg-ink-100 rounded-lg">
                <p className="text-lg font-bold text-primary-300">
                  {col.mean == null ? "0" : formatNumber(col.mean)}
                </p>
                <p className="text-[11px] font-semibold text-txt-3">
                  {t("stats.avg")}
                </p>
              </div>
              <div className="text-center p-2 bg-ink-100 rounded-lg">
                <p className="text-lg font-bold text-primary-300">
                  {col.median == null ? "0" : formatNumber(col.median)}
                </p>
                <p className="text-[11px] font-semibold text-txt-3">
                  {t("stats.median")}
                </p>
              </div>
              <div className="text-center p-2 bg-ink-100 rounded-lg">
                <p className="text-lg font-bold text-primary-300">
                  {col.gradedCount}
                </p>
                <p className="text-[11px] font-semibold text-txt-3">
                  {t("stats.graded")}
                </p>
              </div>
              {col.passRate !== null && (
                <div className="text-center p-2 bg-ink-100 rounded-lg">
                  <p className="text-lg font-bold text-primary-300">
                    {col.passRate}%
                  </p>
                  <p className="text-[11px] font-semibold text-txt-3">
                    {t("stats.passed", { threshold: formatNumber(col.passThreshold ?? 0) })}
                  </p>
                </div>
              )}
            </div>
            {col.passRate !== null && (
              <div className="mb-3">
                <div className="flex justify-between text-xs text-txt-2 mb-1">
                  <span>{t("averagePerformance")}</span>
                  <span>{col.passRate}%</span>
                </div>
                <div className="w-full bg-ink-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${col.passRate >= 70 ? "bg-good/70" : col.passRate >= 50 ? "bg-signal-400/70" : "bg-warn/70"
                      }`}
                    style={{ width: `${Math.min(col.passRate, 100)}%` }}
                  />
                </div>
              </div>
            )}
            <div>
              <p className="text-[11px] text-txt-4 font-semibold mb-3">
                {t("stats.distribution")}
              </p>
              <div className="h-40">
                <GradeHistogramChart column={col} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
