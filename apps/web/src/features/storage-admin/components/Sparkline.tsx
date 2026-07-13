// Minimal trend indicator for stat cards — no axes/grid/legend/tooltip, just
// a thin line + soft wash so a KPI card can show "up/down over the period"
// at a glance. Values render oldest -> newest, left to right.
import { Line } from "react-chartjs-2";
import "../../../lib/chartSetup";
import { getPrimary } from "../../../utils/theme";

interface SparklineProps {
  values: number[];
  className?: string;
}

export function Sparkline({ values, className = "h-8 w-full" }: SparklineProps) {
  if (values.length < 2) return null;

  const p400 = getPrimary(400);

  return (
    <div className={className} aria-hidden="true">
      <Line
        data={{
          labels: values.map((_, i) => i),
          datasets: [
            {
              data: values,
              borderColor: p400,
              backgroundColor: p400 + "1a",
              fill: true,
              tension: 0.35,
              borderWidth: 2,
              pointRadius: 0,
              pointHoverRadius: 0,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          interaction: { intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: { enabled: false },
          },
          scales: {
            x: { display: false },
            y: { display: false },
          },
        }}
      />
    </div>
  );
}
