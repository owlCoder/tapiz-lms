import { Bar } from "react-chartjs-2";
import "../../../../../lib/chartSetup";

interface DistributionChartProps {
  distribution: Array<{ range: string; count: number }>;
  title: string;
}

export function DistributionChart({ distribution, title }: DistributionChartProps) {
  const tickColor =
    getComputedStyle(document.documentElement).getPropertyValue("--color-txt-4").trim() || "#888";
  const gridColor =
    getComputedStyle(document.documentElement).getPropertyValue("--color-border-hi").trim() ||
    "rgba(255,255,255,0.08)";

  return (
    <div className="rounded-xl border border-border bg-ink-200 p-4">
      <p className="mb-3 font-mono text-[10px] uppercase tracking-[.14em] text-txt-4">{title}</p>
      <div className="h-40">
        <Bar
          data={{
            labels: distribution.map((item) => item.range),
            datasets: [
              {
                label: "Broj studenata",
                data: distribution.map((item) => item.count),
                backgroundColor: "rgba(94,231,255,0.3)",
                borderColor: "rgba(94,231,255,0.8)",
                borderWidth: 1,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: {
                beginAtZero: true,
                ticks: { stepSize: 1, color: tickColor },
                grid: { color: gridColor },
              },
              x: {
                ticks: { color: tickColor },
                grid: { display: false },
              },
            },
          }}
        />
      </div>
    </div>
  );
}
