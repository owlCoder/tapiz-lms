// Line chart tracking per-session attendance counts over time.
import { Line } from "react-chartjs-2";
import { resolveTotalStudents } from "../../../../utils/math";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { Info } from "../../../../shared/components/icons";
import { useNamespace } from "../../../../i18n/useNamespace";

export function TrendChart({ stats }: { stats: AttendanceStats }) {
  const { t } = useNamespace('analytics');
  const p700 = getPrimary(700);
  const p400 = getPrimary(400);

  const enrolled = resolveTotalStudents(stats.totalStudents);
  const labels = stats.perSession.map((s) => t("charts.trend.session", { number: s.sessionNumber }));
  const counts = stats.perSession.map((s) => parseInt(s.count));

  const runningAvg = counts.map((_, i) => {
    const slice = counts.slice(0, i + 1);
    return Math.round(slice.reduce((a, b) => a + b, 0) / slice.length);
  });

  const pct = (count: number) =>
    enrolled > 0 ? Math.round((count / enrolled) * 100) : 0;

  const data = {
    labels,
    datasets: [
      {
        label: t("charts.trend.dataset"),
        data: counts,
        borderColor: p700,
        backgroundColor: p700 + "22",
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: p700,
      },
      {
        label: t("charts.trend.movingAvg"),
        data: runningAvg,
        borderColor: p400,
        backgroundColor: "transparent",
        borderDash: [4, 4],
        tension: 0.35,
        pointRadius: 0,
      },
    ],
  };

  if (stats.perSession.length === 0)
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
          <Info size={18} className="text-gray-500" />
        </div>
        <p className="text-xs text-gray-400 mt-0.5">{t("charts.trend.noData")}</p>
      </div>
    );

  return (
    <Line
      data={data}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: { font: { size: 11 }, boxWidth: 12, color: getCssVar("--color-txt-3") },
          },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                ` ${ctx.dataset.label}: ${ctx.parsed.y} (${pct(ctx.parsed.y ?? 0)}%)`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: enrolled > 0 ? enrolled + 1 : undefined,
            ticks: { stepSize: 1, color: getCssVar("--color-txt-3") },
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
            title: { display: true, text: t("charts.trend.yAxis"), color: getCssVar("--color-txt-3") },
          },
          x: {
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
            ticks: { font: { size: 10 }, color: getCssVar("--color-txt-3") },
          },
        },
      }}
    />
  );
}
