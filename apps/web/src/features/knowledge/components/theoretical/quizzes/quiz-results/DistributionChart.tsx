import { Bar } from "react-chartjs-2";
import { useTranslation } from "react-i18next";
import "../../../../../../lib/chartSetup";
import { getPrimary, getCssVar } from "../../../../../../utils/theme";

interface DistributionChartProps {
  distribution: Array<{ range: string; count: number }>;
  title: string;
}

export function DistributionChart({ distribution, title }: DistributionChartProps) {
  const { t } = useTranslation("knowledge");
  const axisColor = getCssVar("--color-txt-3");
  const gridColor = getCssVar("--color-border");
  const barColor = getPrimary(700);
  const maxCount = Math.max(...distribution.map((item) => item.count), 1);

  return (
    <div className="rounded-xl border border-border p-3">
      <p className="mb-2 text-xs font-semibold text-txt-3">{title}</p>

      <div className="h-44">
        <Bar
          data={{
            labels: distribution.map((item) => item.range),
            datasets: [
              {
                label: t("quiz.distributionDataset"),
                data: distribution.map((item) => item.count),
                backgroundColor: barColor,
                borderRadius: 6,
                maxBarThickness: 56,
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
                  label: (ctx) => ` ${t("quiz.distributionTooltip", { count: ctx.parsed.y })}`,
                },
              },
            },
            scales: {
              y: {
                beginAtZero: true,
                max: maxCount + 1,
                ticks: { precision: 0, color: axisColor, font: { size: 10 } },
                grid: { color: gridColor },
                border: { display: false },
              },
              x: {
                ticks: { color: axisColor, font: { size: 10 } },
                grid: { display: false },
                border: { color: gridColor },
              },
            },
          }}
        />
      </div>
    </div>
  );
}
