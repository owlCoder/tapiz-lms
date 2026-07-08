// Line chart showing a single student's cumulative attendance rate over time.
import { Line } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import { Info } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { StudentProgressPoint } from "../../utils/studentProgressSeries";

interface Props {
  points: StudentProgressPoint[];
}

export function StudentRateTrendChart({ points }: Props) {
  const { t } = useNamespace("analytics");

  if (points.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <Info size={28} className="text-txt-2 mb-2" />
        <p className="text-sm text-txt-3 mt-0.5">{t("studentProgress.rateTrend.noData")}</p>
      </div>
    );
  }

  const p700 = getPrimary(700);
  const labels = points.map((p) => t("studentProgress.session", { number: p.sessionNumber }));

  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: t("studentProgress.rateTrend.dataset"),
            data: points.map((p) => p.cumulativeRate),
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
              label: (ctx) => t("studentProgress.rateTrend.tooltip", { pct: ctx.parsed.y ?? 0 }),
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
            title: { display: true, text: t("studentProgress.rateTrend.yAxis"), color: getCssVar("--color-txt-3") },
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

