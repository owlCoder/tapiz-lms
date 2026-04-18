// Bar chart showing how many students fall into each attendance-rate bucket.
import { Bar } from "react-chartjs-2";
import type { AttendanceMatrix } from "../../../models/attendance/AttendanceStats";

function getPrimary(shade: number) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-primary-${shade}`).trim() || "#6d28d9";
}

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

export function DistributionChart({ matrix }: { matrix: AttendanceMatrix }) {
  const { rows, totalSessions } = matrix;
  if (rows.length === 0) return null;

  const buckets = Array(10).fill(0);
  rows.forEach((r) => {
    const p = pct(r.totalCount, totalSessions);
    buckets[Math.min(9, Math.floor(p / 10))]++;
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
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ` ${ctx.parsed.y} studenata` } } },
        scales: {
          y: {
            beginAtZero: true,
            max: maxBucket + 1,
            ticks: { stepSize: 1, color: "rgba(148, 163, 184, 0.90)" },
            grid: { color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" }
          },
          x: {
            grid: { display: false, color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" },
            ticks: { font: { size: 10 }, color: "rgba(148, 163, 184, 0.90)" }
          },
        },
      }}
    />
  );
}
