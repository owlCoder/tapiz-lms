// Horizontal bar chart comparing each student's absences against the threshold.
import { Bar } from "react-chartjs-2";
import type { AttendanceStats } from "../../../models/attendance/AttendanceStats";

function getPrimary(shade: number) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-primary-${shade}`).trim() || "#6d28d9";
}

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

export function ComparisonBar({ stats, absenceThreshold }: { stats: AttendanceStats; absenceThreshold: number }) {
  if (stats.perStudent.length === 0) return null;

  const p700 = getPrimary(700);
  const students = stats.perStudent.map((s) => ({
    label: `${s.lastName} ${s.firstName[0]}.`,
    count: parseInt(s.count),
    absences: stats.totalSessions - parseInt(s.count),
    ratio: pct(parseInt(s.count), stats.totalSessions),
  })).sort((a, b) => b.ratio - a.ratio);

  const above = students.filter((s) => s.absences <= absenceThreshold).length;
  const below = students.length - above;

  return (
    <>
      <div className="flex gap-4 mb-4 text-sm">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: p700 }} />
          <span className="text-gray-600">Ispunili normu: <strong>{above}</strong></span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-red-300 inline-block" />
          <span className="text-gray-600">Prekoračili prag: <strong>{below}</strong></span>
        </span>
      </div>
      <div style={{ height: Math.max(220, students.length * 22) }}>
        <Bar
          data={{
            labels: students.map((s) => s.label),
            datasets: [{ label: "Prisustvo (%)", data: students.map((s) => s.ratio), backgroundColor: students.map((s) => s.absences <= absenceThreshold ? p700 : "#fca5a5"), borderRadius: 4 }],
          }}
          options={{
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false, labels: { color: "rgba(148, 163, 184, 0.90)" } },
              tooltip: { callbacks: { label: (ctx) => ` ${ctx.parsed.x}% (${students[ctx.dataIndex].count}/${stats.totalSessions} termina)` } },
            },
            scales: {
              x: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%`, font: { size: 10 }, color: "rgba(148, 163, 184, 0.90)" }, grid: { color: "rgba(148, 163, 184, 0.25)" } },
              y: { grid: { display: false, color: "rgba(148, 163, 184, 0.25)" }, ticks: { font: { size: 10 }, color: "rgba(148, 163, 184, 0.90)" } },
            },
          }}
        />
      </div>
      <p className="text-xs text-primary-600 mt-2 text-center">Zeleno u normi ≤{absenceThreshold} izostanaka</p>
    </>
  );
}
