// Line chart tracking per-session attendance counts over time.
import { Line } from "react-chartjs-2";
import { resolveTotalStudents } from "../../../utils/math";
import { getPrimary } from "../../../utils/theme";
import type { AttendanceStats } from "../../../models/attendance/AttendanceStats";


export function TrendChart({ stats }: { stats: AttendanceStats }) {
  if (stats.perSession.length === 0) return null;

  const p700 = getPrimary(700);
  const p400 = getPrimary(400);

  const enrolled = resolveTotalStudents(stats.totalStudents);
  const labels   = stats.perSession.map((s) => `T${s.sessionNumber}`);
  const counts   = stats.perSession.map((s) => parseInt(s.count));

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
        label: "Prisutnih studenata",
        data: counts,
        borderColor: p700,
        backgroundColor: p700 + "22",
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: p700,
      },
      {
        label: "Pokretni prosek",
        data: runningAvg,
        borderColor: p400,
        backgroundColor: "transparent",
        borderDash: [4, 4],
        tension: 0.35,
        pointRadius: 0,
      },
    ],
  };

  return (
    <Line
      data={data}
      options={{
        responsive: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: { font: { size: 11 }, boxWidth: 12, color: "rgba(148, 163, 184, 0.90)" },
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
            // cap at enrolled+1 only when we have a valid enrolled count
            max: enrolled > 0 ? enrolled + 1 : undefined,
            ticks: { stepSize: 1, color: "rgba(148, 163, 184, 0.90)" },
            grid: { color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" },
          },
          x: {
            grid: { color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" },
            ticks: { font: { size: 10 }, color: "rgba(148, 163, 184, 0.90)" },
          },
        },
      }}
    />
  );
}