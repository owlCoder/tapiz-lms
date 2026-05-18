import { useMemo } from "react";
import { Line } from "react-chartjs-2";
import { getPrimaryColor, resolveEnrolled } from "../../../../utils/comparisonHelpers";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { BarChart as BarChartIcon } from "../../../../shared/components/icons";

const AMBER = "#f59e0b";

export interface TrendCompareChartProps {
  statsA: AttendanceStats;
  statsB: AttendanceStats;
  nameA: string;
  nameB: string;
}

export function TrendCompareChart({ statsA, statsB, nameA, nameB }: TrendCompareChartProps) {
  const primaryColor = useMemo(() => getPrimaryColor(), []);

  const hasData = statsA?.perSession?.length > 0 || statsB?.perSession?.length > 0;

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
          <BarChartIcon size={18} className="text-gray-500" />
        </div>
        <p className="text-xs text-gray-400 mt-0.5">Nema dostupnih podataka za distribuciju prisustva</p>
      </div>
    );
  }

  const maxLen = Math.max(statsA.perSession.length, statsB.perSession.length);
  const labels = Array.from({ length: maxLen }, (_, i) => `T${i + 1}`);

  const enrolledA = resolveEnrolled(statsA);
  const enrolledB = resolveEnrolled(statsB);

  const toPercent = (stats: AttendanceStats, enrolled: number) =>
    stats.perSession.map((s) =>
      enrolled > 0 ? Math.round((parseInt(s.count) / enrolled) * 100) : 0,
    );

  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: nameA,
            data: toPercent(statsA, enrolledA),
            borderColor: primaryColor,
            backgroundColor: primaryColor + "22",
            fill: false,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: primaryColor,
          },
          {
            label: nameB,
            data: toPercent(statsB, enrolledB),
            borderColor: AMBER,
            backgroundColor: AMBER + "22",
            fill: false,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: AMBER,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: { font: { size: 11 }, boxWidth: 12, color: "rgba(148,163,184,0.9)" },
          },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y}%` } },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 105,
            ticks: { callback: (v) => `${v}%`, color: "rgba(148,163,184,0.9)" },
            grid: { color: "rgba(148,163,184,0.2)" },
            border: { color: "rgba(148,163,184,0.9)" },
          },
          x: {
            ticks: { font: { size: 10 }, color: "rgba(148,163,184,0.9)" },
            grid: { color: "rgba(148,163,184,0.2)" },
            border: { color: "rgba(148,163,184,0.9)" },
          },
        },
      }}
    />
  );
}
