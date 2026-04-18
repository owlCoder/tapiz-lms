// Bar chart highlighting sessions with unusually high absence rates.
import { useRef, useEffect } from "react";
import { Chart, registerables } from "chart.js";
import type { AttendanceStats } from "../../../models/attendance/AttendanceStats";

Chart.register(...registerables);

interface Props {
  stats: AttendanceStats;
  thresholdPercent?: number;
}

function getTotalStudents(stats: AttendanceStats): number {
  const raw = stats.totalStudents as unknown;
  if (typeof raw === "number") return raw;
  if (Array.isArray(raw) && raw.length > 0) {
    const first = raw[0];
    if (first && typeof first === "object" && first !== null && "count" in first) {
      const count = (first as { count: unknown }).count;
      const val = typeof count === "string" ? Number(count) : typeof count === "number" ? count : NaN;
      return isNaN(val) ? 0 : val;
    }
  }
  return 0;
}

export function AbsenceSpikesChart({ stats, thresholdPercent = 30 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  const getCssVar = (varName: string) => getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  useEffect(() => {
    const primaryHex = getCssVar('--color-primary-700');
    if (!canvasRef.current) return;

    const totalStudents = getTotalStudents(stats);
    if (!stats.perSession.length || totalStudents === 0) {
      if (chartRef.current) chartRef.current.destroy();
      return;
    }

    const sessions = stats.perSession.map(s => `Termin ${s.sessionNumber}`);
    const absenceRates = stats.perSession.map(s => {
      const attended = Number(s.count);
      if (isNaN(attended)) return 0;
      return ((totalStudents - attended) / totalStudents) * 100;
    });

    if (chartRef.current) chartRef.current.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels: sessions,
        datasets: [{
          label: "Stopa odsustva (%)",
          data: absenceRates,
          backgroundColor: absenceRates.map(rate =>
            rate > thresholdPercent ? "rgba(239, 68, 68, 0.6)" : primaryHex
          ),
          borderColor: absenceRates.map(rate =>
            rate > thresholdPercent ? "rgb(239, 68, 68, 0.6)" : primaryHex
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
            ticks: { callback: (val) => `${val}%`, color: "rgba(148, 163, 184, 0.90)" },
          },
        },
      },
    });

    return () => chartRef.current?.destroy();

  }, [stats, thresholdPercent]);

  const totalStudents = getTotalStudents(stats);
  if (!stats.perSession.length) return <p className="text-sm text-center py-8">Nema podataka o terminima</p>;
  if (totalStudents === 0) return <p className="text-sm text-center py-8">Nema upisanih studenata</p>;

  return <canvas ref={canvasRef} height={250} className="w-full" />;
}
