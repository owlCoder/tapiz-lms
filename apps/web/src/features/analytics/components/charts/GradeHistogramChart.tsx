// Bar chart showing the grade distribution (histogram) for one score-sheet column.
import { Bar } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import { Info } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { ScoreColumnDistribution } from "../../../../shared/models/ScoreDistribution";

interface Props {
  column: ScoreColumnDistribution;
}

export function GradeHistogramChart({ column }: Props) {
  const { t } = useNamespace("analytics");

  if (column.gradedCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <Info size={28} className="text-txt-2 mb-2" />
        <p className="text-sm text-txt-3 mt-0.5">{t("charts.gradeHistogram.noData")}</p>
      </div>
    );
  }

  const p700 = getPrimary(700);
  const labels = column.buckets.map((b) => `${Math.round(b.bucketStart)}–${Math.round(b.bucketEnd)}`);
  const passThreshold = column.passThreshold ?? (column.maxPoints != null ? column.maxPoints * 0.51 : null);

  return (
    <Bar
      data={{
        labels,
        datasets: [{
          label: t("charts.gradeHistogram.dataset"),
          data: column.buckets.map((b) => b.count),
          backgroundColor: column.buckets.map((b) =>
            passThreshold == null || b.bucketStart >= passThreshold ? p700 : "rgba(245,158,11,0.7)",
          ),
          borderRadius: 4,
        }],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => ` ${t("charts.gradeHistogram.tooltip", { count: ctx.parsed.y })}` } },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: getCssVar("--color-txt-3") },
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
          },
          x: {
            ticks: { font: { size: 10 }, color: getCssVar("--color-txt-3") },
            grid: { display: false },
            border: { color: getCssVar("--color-txt-3") },
          },
        },
      }}
    />
  );
}
