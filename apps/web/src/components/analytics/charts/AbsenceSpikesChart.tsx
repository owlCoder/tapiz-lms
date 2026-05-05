// Bar chart highlighting sessions with unusually high absence rates.
import { useRef, useEffect } from "react";
import { resolveTotalStudents } from "../../../utils/math";
import { getCssVar } from "../../../utils/theme";
import { Chart, registerables } from "chart.js";
import type { AttendanceStats } from "../../../models/attendance/AttendanceStats";
import { BarChart } from "../../icons";
import { NoStudentsState } from "../../shared/NoStudentsState";

Chart.register(...registerables);


/** Normalise totalStudents — backend may send number OR [{count:string}] */

interface Props {
  stats: AttendanceStats;
  thresholdPercent?: number;
}

export function AbsenceSpikesChart({ stats, thresholdPercent = 30 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const primaryHex = getCssVar("--color-primary-700");
    const totalStudents = resolveTotalStudents(stats.totalStudents);

    if (!canvasRef.current || stats.perSession.length === 0 || totalStudents === 0) {
      chartRef.current?.destroy();
      chartRef.current = null;
      return;
    }

    const sessions = stats.perSession.map((s) => `Termin ${s.sessionNumber}`);
    const absenceRates = stats.perSession.map((s) => {
      const attended = Number(s.count);
      return isNaN(attended) ? 0 : ((totalStudents - attended) / totalStudents) * 100;
    });

    chartRef.current?.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels: sessions,
        datasets: [{
          label: "Stopa odsustva (%)",
          data: absenceRates,
          backgroundColor: absenceRates.map((r) =>
            r > thresholdPercent ? "rgba(239, 68, 68, 0.6)" : primaryHex,
          ),
          borderColor: absenceRates.map((r) =>
            r > thresholdPercent ? "rgba(239, 68, 68, 0.8)" : primaryHex,
          ),
          borderWidth: 1,
          borderRadius: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const raw = ctx.raw as number;
                if (isNaN(raw)) return "Nema podataka";
                return `${raw.toFixed(1)}% odsutnih (${Math.round((raw / 100) * totalStudents)} studenta)`;
              },
            },
          },
          legend: { position: "top", labels: { color: "rgba(148, 163, 184, 0.90)", font: { size: 12 } } },
        },
        scales: {
          x: {
            grid: { color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" },
            ticks: { color: "rgba(148, 163, 184, 0.90)" },
          },
          y: {
            title: { display: true, text: "Odsustva (%)", color: "rgba(148, 163, 184, 0.90)" },
            min: 0,
            max: 100,
            grid: { color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" },
            ticks: { callback: (v) => `${v}%`, color: "rgba(148, 163, 184, 0.90)" },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); chartRef.current = null; };
    // Re-build when session data or threshold changes
  }, [stats.perSession, stats.totalStudents, thresholdPercent]);

  const totalStudents = resolveTotalStudents(stats.totalStudents);
  if (stats.perSession.length === 0)
    return <div className="flex flex-col items-center justify-center text-center py-12">
      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
        <BarChart size={18} className="text-gray-500" />
      </div>
      <p className="text-xs text-gray-400 mt-0.5">Nema dostupnih podataka za distribuciju prisustva</p>
    </div>;
  if (totalStudents !== 0)
    return <NoStudentsState message="Nema upisanih studenata" />;

  return <canvas ref={canvasRef} height={250} className="w-full" />;
}
