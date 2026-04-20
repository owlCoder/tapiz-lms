// Bar chart highlighting sessions with unusually high absence rates.
import { useRef, useEffect } from "react";
import { Chart, registerables } from "chart.js";
import type { AttendanceStats } from "../../../models/attendance/AttendanceStats";

Chart.register(...registerables);

function getCssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Normalise totalStudents — backend may send number OR [{count:string}] */
function resolveTotalStudents(raw: unknown): number {
  if (typeof raw === "number") return raw;
  if (Array.isArray(raw) && raw.length > 0) {
    const first = raw[0];
    if (first && typeof first === "object" && "count" in first) {
      const val = Number((first as { count: unknown }).count);
      return isNaN(val) ? 0 : val;
    }
  }
  return 0;
}

interface Props {
  stats: AttendanceStats;
  thresholdPercent?: number;
}

export function AbsenceSpikesChart({ stats, thresholdPercent = 30 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef  = useRef<Chart | null>(null);

  useEffect(() => {
    const primaryHex    = getCssVar("--color-primary-700");
    const totalStudents = resolveTotalStudents(stats.totalStudents);

    if (!canvasRef.current || stats.perSession.length === 0 || totalStudents === 0) {
      chartRef.current?.destroy();
      chartRef.current = null;
      return;
    }

    const sessions     = stats.perSession.map((s) => `Termin ${s.sessionNumber}`);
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
            grid:   { color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" },
            ticks:  { color: "rgba(148, 163, 184, 0.90)" },
          },
          y: {
            title: { display: true, text: "Odsustva (%)", color: "rgba(148, 163, 184, 0.90)" },
            min: 0,
            max: 100,
            grid:   { color: "rgba(148, 163, 184, 0.25)" },
            border: { color: "rgba(148, 163, 184, 0.90)" },
            ticks:  { callback: (v) => `${v}%`, color: "rgba(148, 163, 184, 0.90)" },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); chartRef.current = null; };
  // Re-build when session data or threshold changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.perSession, stats.totalStudents, thresholdPercent]);

  const totalStudents = resolveTotalStudents(stats.totalStudents);
  if (stats.perSession.length === 0)
    return <p className="text-sm text-center py-8">Nema podataka o terminima</p>;
  if (totalStudents === 0)
    return <p className="text-sm text-center py-8">Nema upisanih studenata</p>;

  return <canvas ref={canvasRef} height={250} className="w-full" />;
}
