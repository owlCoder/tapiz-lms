// Bar chart showing how many students fall into each attendance-rate bucket.
import { Bar } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { pct } from "../../../../utils/math";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import type { AttendanceMatrix } from "../../../../shared/models/AttendanceStats";
import { BarChart, EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function DistributionChart({ matrix }: { matrix: AttendanceMatrix }) {
  const { t } = useNamespace('analytics');
  const { rows, totalSessions } = matrix;

  if (rows.length === 0) {
    return (
      <EmptyState
        glyph="people"
        icon={<BarChart size={24} />}
        size="compact"
        surface={false}
        className="h-full min-h-32"
        message={t("charts.distribution.noData")}
        description={t("charts.distribution.noDataDescription")}
      />
    );
  }

  const buckets = Array(10).fill(0);
  rows.forEach((r) => {
    const percent = pct(r.totalCount, totalSessions);
    buckets[Math.min(9, Math.floor(percent / 10))]++;
  });

  const labels = buckets.map((_, i) => `${i * 10}–${i * 10 + 10}%`);
  const maxBucket = Math.max(...buckets, 1);
  const p700 = getPrimary(700);

  return (
    <Bar
      data={{
        labels,
        datasets: [{ label: t("charts.distribution.dataset"), data: buckets, backgroundColor: p700, borderRadius: 6 }],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ` ${t("charts.distribution.tooltip", { count: ctx.parsed.y })}` } } },
        scales: {
          y: {
            beginAtZero: true,
            max: maxBucket + 1,
            ticks: { stepSize: 1, color: getCssVar("--color-txt-3") },
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") }
          },
          x: {
            grid: { display: false, color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
            ticks: { font: { size: 10 }, color: getCssVar("--color-txt-3") }
          },
        },
      }}
    />
  );
}
