import { useTranslation } from "react-i18next";
import { SheetFull } from "../../../shared/models/SheetFull";
import { useScoreDistribution } from "../hooks";
import { GradeHistogramChart } from "../../analytics";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { BarChart, EmptyState } from "@tapizlabs/ui";

export function StatsPanel({ sheet }: { sheet: SheetFull }) {
  const { t } = useTranslation("scoresheet");
  const numCols = sheet.columns.filter((c) => c.type !== "text");
  const { data: distribution, isLoading } = useScoreDistribution(sheet.id);

  if (numCols.length === 0)
    return <EmptyState size="compact" surface={false} icon={<BarChart />} title={t("stats.noNumericCols")} />;

  if (isLoading || !distribution) return <PageLoadingState />;

  const formatNumber = (value: number): string => {
    const rounded = Math.round(value * 100) / 100;
    return rounded % 1 === 0 ? rounded.toString() : rounded.toFixed(2);
  };

  return (
    <ul className="grid grid-cols-1 gap-3 text-left lg:grid-cols-2">
      {distribution.columns.map((col) => {
        if (col.gradedCount === 0) return null;
        const facts = [
          { label: t("stats.avg"), value: col.mean == null ? "0" : formatNumber(col.mean) },
          { label: t("stats.median"), value: col.median == null ? "0" : formatNumber(col.median) },
          { label: t("stats.graded"), value: col.gradedCount },
          ...(col.passRate === null ? [] : [{ label: t("stats.passed", { threshold: formatNumber(col.passThreshold ?? 0) }), value: `${col.passRate}%` }]),
        ];

        return (
          <li key={col.columnId} className="space-y-3 rounded-xl border border-border p-3">
            <p className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-txt-1">{col.columnName}</span>
              <span className="text-xs text-txt-4">{t("stats.maxPoints")}: {col.maxPoints ?? t("stats.noMax")}</span>
            </p>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {facts.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className="truncate text-xs text-txt-3">{fact.label}</dt>
                  <dd className="font-mono text-lg font-bold tabular-nums text-txt-1">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <div>
              <p className="mb-2 text-xs font-semibold text-txt-3">{t("stats.distribution")}</p>
              <div className="h-40">
                <GradeHistogramChart column={col} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
