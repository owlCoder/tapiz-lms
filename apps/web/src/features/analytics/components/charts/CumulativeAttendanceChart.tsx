// Line chart showing cumulative attendance totals across sessions.
import { useRef, useEffect } from "react";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import { Chart, registerables } from "chart.js";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { Info } from "../../../../shared/components/icons";

Chart.register(...registerables);


export function CumulativeAttendanceChart({ stats }: { stats: AttendanceStats }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const p700 = getPrimary(700);
    if (!canvasRef.current || stats.perSession.length === 0) {
      chartRef.current?.destroy();
      chartRef.current = null;
      return;
    }

    const sessions = stats.perSession.map((s) => `Termin ${s.sessionNumber}`);
    const cumulative = stats.perSession.reduce<number[]>((acc, s, idx) => {
      acc.push((idx === 0 ? 0 : acc[idx - 1]) + Number(s.count));
      return acc;
    }, []);

    chartRef.current?.destroy();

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
        maintainAspectRatio: false,
        plugins: {
          tooltip: { callbacks: { label: (ctx) => `Ukupno prisustava: ${ctx.raw}` } },
          legend: { position: "top", labels: { color: getCssVar("--color-txt-3"), font: { size: 12 } } },
        },
        scales: {
          y: {
            title: { display: true, text: "Broj evidentiranih prisustava", color: getCssVar("--color-txt-3") },
            beginAtZero: true,
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
            ticks: { color: getCssVar("--color-txt-3") },
          },
          x: {
            ticks: { maxRotation: 45, autoSkip: true, color: getCssVar("--color-txt-3") },
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); chartRef.current = null; };
    // Re-build whenever the actual session data changes
  }, [stats.perSession]);

  if (stats.perSession.length === 0)
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
          <Info size={18} className="text-gray-500" />
        </div>
        <p className="text-xs text-gray-400 mt-0.5">Nema dostupnih podataka za prisustva</p>
      </div>
    );
    
  return <div className="w-full h-full">
    <canvas ref={canvasRef} className="w-full h-full" />
  </div>;
}