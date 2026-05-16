// Bar chart showing how many students fall into each attendance-rate bucket.
import { Bar } from "react-chartjs-2";
import { pct } from "../../../../utils/math";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import type { AttendanceMatrix } from "../../../../shared/models/AttendanceStats";
import { BarChart } from "../../../../shared/components/icons";

export function DistributionChart({ matrix }: { matrix: AttendanceMatrix }) {
  const { rows, totalSessions } = matrix;

  // No data state
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
          <BarChart size={18} className="text-gray-500" />
        </div>
        <p className="text-xs text-gray-400 mt-0.5">Nema dostupnih podataka za raspodelu</p>
      </div>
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
        datasets: [{ label: "Studenti", data: buckets, backgroundColor: p700, borderRadius: 6 }],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ` ${ctx.parsed.y} studenata` } } },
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