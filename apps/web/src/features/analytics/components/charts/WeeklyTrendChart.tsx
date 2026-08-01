// Line chart showing attendance rate per calendar week for a subject (current + previous academic year).
import { Line } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import { EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { AttendanceWeeklyTrend } from "../../../../shared/models/AttendanceStats";

interface Props {
  trend: AttendanceWeeklyTrend;
}

export function WeeklyTrendChart({ trend }: Props) {
  const { t } = useNamespace("analytics");

  if (trend.weeks.length === 0) {
    return (
      <EmptyState glyph="attendance" size="compact" surface={false} className="h-full min-h-32" message={t("charts.weeklyTrend.noData")} />
    );
  }

  const p700 = getPrimary(700);
  const labels = trend.weeks.map((w) =>
    new Date(w.weekStart).toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" }),
  );

  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: t("charts.weeklyTrend.dataset"),
            data: trend.weeks.map((w) => w.avgAttendancePct),
            borderColor: p700,
            backgroundColor: p700 + "22",
            fill: true,
            tension: 0.35,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: p700,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => t("charts.weeklyTrend.tooltip", { pct: ctx.parsed.y ?? 0 }),
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            ticks: { stepSize: 20, color: getCssVar("--color-txt-3") },
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
          },
          x: {
            ticks: { font: { size: 10 }, color: getCssVar("--color-txt-3") },
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
          },
        },
      }}
    />
  );
}
