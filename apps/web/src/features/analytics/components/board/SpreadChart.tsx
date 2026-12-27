import { Bar } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { useNamespace } from "../../../../i18n/useNamespace";
import { chartColors } from "./chartTheme";
import type { Figures } from "./figures";

interface Series {
  name: string;
  figures: Figures;
}

const BANDS = ["0–20%", "20–40%", "40–60%", "60–80%", "80–100%"];

/** How the students are spread over the attendance scale. */
export function SpreadChart({ own, other }: { own: Series; other: Series | null }) {
  const { t } = useNamespace("analytics");
  const colors = chartColors();
  const dataset = (series: Series, color: string) => ({ label: series.name, data: series.figures.spread, backgroundColor: color, borderRadius: 4 });

  return (
    <Bar
      data={{ labels: BANDS, datasets: [dataset(own, colors.own), ...(other ? [dataset(other, colors.other)] : [])] }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => ` ${t("board.spreadTooltip", { name: ctx.dataset.label, percent: ctx.parsed.y })}` } },
        },
        scales: {
          y: { beginAtZero: true, ticks: { callback: (value) => `${value}%`, color: colors.axis, maxTicksLimit: 5 }, grid: { color: colors.grid }, border: { display: false } },
          x: { ticks: { color: colors.axis, font: { size: 10 } }, grid: { display: false }, border: { color: colors.grid } },
        },
      }}
    />
  );
}
