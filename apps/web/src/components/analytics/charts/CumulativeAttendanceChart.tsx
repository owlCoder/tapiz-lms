// Line chart showing cumulative attendance totals across sessions.
import { useRef, useEffect } from "react";
import { Chart, registerables } from "chart.js";
import type { AttendanceStats } from "../../../models/attendance/AttendanceStats";

Chart.register(...registerables);

interface Props {
  stats: AttendanceStats;
}

function getPrimary(shade: number) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-primary-${shade}`).trim() || "#6d28d9";
}

export function CumulativeAttendanceChart({ stats }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  useEffect(() => {
    const p700 = getPrimary(700);
    if (!canvasRef.current || !stats.perSession.length) return;

    const sessions = stats.perSession.map(s => `Termin ${s.sessionNumber}`);
    const cumulative = stats.perSession.reduce<number[]>((acc, s, idx) => {
      const prev = idx === 0 ? 0 : acc[idx - 1];
      acc.push(prev + Number(s.count));
      return acc;
    }, []);

    if (chartRef.current) chartRef.current.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels: sessions,
        datasets: [{
          label: "Kumulativno prisustvo",
          data: cumulative,
          borderColor: p700,
          backgroundColor: p700 + "22",
          fill: true,
          tension: 0.3,
          pointRadius: 3,
          pointHoverRadius: 5,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          tooltip: { callbacks: { label: (ctx) => `Ukupno prisustava: ${ctx.raw}` } },
          legend: { position: "top",  labels: { color: "rgba(148, 163, 184, 0.90)", font: { size: 12 } } },
        },
        scales: {
          y: {
            title: { display: true, text: "Broj evidentiranih prisustava", color: "rgba(148, 163, 184, 0.90)" },
            beginAtZero: true,
            grid: { color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" },
            ticks: { color: "rgba(148, 163, 184, 0.90)" }
          },
          x: {
            ticks: { maxRotation: 45, autoSkip: true, color: "rgba(148, 163, 184, 0.90)" },
            grid: { color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" }
          },
        },
      }
    });

    return () => chartRef.current?.destroy();

  }, [stats]);

  if (!stats.perSession.length) return <p className="text-center text-gray-400 text-sm">Nema podataka terminima</p>;

  return <canvas ref={canvasRef} height={250} className="w-full" />;
}
