import { useRef, useEffect } from "react";
import { Chart, registerables } from "chart.js";
import { getPrimary, getCssVar } from "../../../utils/theme";
import type { StudentProgressEntry } from "../services/studentProgressService";

Chart.register(...registerables);

interface Props {
  entries: StudentProgressEntry[];
}

export function StudentProgressChart({ entries }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current || entries.length === 0) {
      chartRef.current?.destroy();
      chartRef.current = null;
      return;
    }

    const p300 = getPrimary(300);
    const labels = entries.map((e) => `${e.academicYear}\n${e.sheetName}`);

    chartRef.current?.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Bodovi",
            data: entries.map((e) => e.totalPoints),
            borderColor: p300,
            backgroundColor: p300 + "22",
            fill: true,
            tension: 0.3,
            pointRadius: 5,
            pointHoverRadius: 7,
          },
          {
            label: "Maksimum",
            data: entries.map((e) => e.maxPoints),
            borderColor: getCssVar("--color-txt-4"),
            borderDash: [4, 4],
            backgroundColor: "transparent",
            pointRadius: 3,
            tension: 0.1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "top", labels: { color: getCssVar("--color-txt-3"), font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const entry = entries[ctx.dataIndex];
                if (ctx.datasetIndex === 0) {
                  const pct = entry.maxPoints > 0
                    ? ` (${Math.round((entry.totalPoints / entry.maxPoints) * 100)}%)`
                    : "";
                  return `Bodovi: ${ctx.parsed.y}${pct}`;
                }
                return `Maksimum: ${ctx.parsed.y}`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: getCssVar("--color-border") },
            ticks: { color: getCssVar("--color-txt-3") },
          },
          x: {
            ticks: { color: getCssVar("--color-txt-3"), maxRotation: 30 },
            grid: { color: getCssVar("--color-border") },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); chartRef.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);

  return <canvas ref={canvasRef} style={{ width: "100%", height: "100%" }} />;
}
