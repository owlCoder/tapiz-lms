import { Line } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { useNamespace } from "../../../../i18n/useNamespace";
import { chartColors } from "./chartTheme";
import type { Figures } from "./figures";

interface Series {
  name: string;
  figures: Figures;
}

/** Share of the enrolled students present at each session. */
export function SessionRateChart({ own, other }: { own: Series; other: Series | null }) {
  const { t } = useNamespace("analytics");
  const colors = chartColors();
  const longest = other && other.figures.perSession.length > own.figures.perSession.length ? other : own;
  const dataset = (series: Series, color: string, dashed: boolean) => ({
    label: series.name,
    data: series.figures.perSession.map((session) => session.percent),
    borderColor: color,
    backgroundColor: color,
    borderDash: dashed ? [5, 4] : undefined,
    borderWidth: 2,
    tension: 0.3,
    pointRadius: 3,
  });

  return (
    <Line
      data={{
        labels: longest.figures.perSession.map((session) => t("charts.trend.session", { number: session.number })),
        datasets: [dataset(own, colors.own, false), ...(other ? [dataset(other, colors.other, true)] : [])],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: !!other, position: "bottom", labels: { font: { size: 11 }, boxWidth: 12, color: colors.axis } },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y}%` } },
        },
        scales: {
          y: { min: 0, max: 100, ticks: { stepSize: 25, callback: (value) => `${value}%`, color: colors.axis }, grid: { color: colors.grid }, border: { display: false } },
          x: { ticks: { color: colors.axis, font: { size: 10 } }, grid: { display: false }, border: { color: colors.grid } },
        },
      }}
    />
  );
}
