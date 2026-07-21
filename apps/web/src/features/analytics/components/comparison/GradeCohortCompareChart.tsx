import { Bar } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import type { ScoreColumnDistribution } from "../../../../shared/models/ScoreDistribution";
import { BarChart as BarChartIcon } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

const AMBER = "var(--color-signal-400)";

export interface GradeCohortCompareChartProps {
  columnA: ScoreColumnDistribution;
  columnB: ScoreColumnDistribution;
  nameA: string;
  nameB: string;
}

export function GradeCohortCompareChart({ columnA, columnB, nameA, nameB }: GradeCohortCompareChartProps) {
  const { t } = useNamespace("analytics");
  const p700 = getPrimary(700);

  const hasData = columnA.gradedCount > 0 && columnB.gradedCount > 0;

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12">
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-tint-lavender text-primary-300">
          <BarChartIcon size={20} />
        </span>
        <p className="text-xs text-txt-3 mt-0.5">{t("charts.gradeCohortCompare.noData")}</p>
      </div>
    );
  }

  // Buckets may differ in width between the two columns (each is derived from its own
  // maxPoints/observed range) - labels use column A's bucket boundaries for the x-axis,
  // which is a reasonable approximation when comparing sections of the same exam/column.
  const labels = columnA.buckets.map((b) => `${Math.round(b.bucketStart)}–${Math.round(b.bucketEnd)}`);

  return (
    <Bar
      data={{
        labels,
        datasets: [
          { label: nameA, data: columnA.buckets.map((b) => b.count), backgroundColor: p700 + "cc", borderRadius: 4 },
          { label: nameB, data: columnB.buckets.map((b) => b.count), backgroundColor: AMBER + "cc", borderRadius: 4 },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: { font: { size: 11 }, boxWidth: 12, color: getCssVar("--color-txt-3") },
          },
          tooltip: { callbacks: { label: (ctx) => ` ${t("charts.gradeCohortCompare.tooltip", { label: ctx.dataset.label, count: ctx.parsed.y })}` } },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: getCssVar("--color-txt-3") },
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
          },
          x: {
            ticks: { color: getCssVar("--color-txt-3"), font: { size: 10 } },
            grid: { display: false },
            border: { color: getCssVar("--color-txt-3") },
          },
        },
      }}
    />
  );
}
