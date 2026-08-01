// Line chart showing cumulative attendance totals across sessions.
import { useRef, useEffect } from "react";
import { getPrimary, getCssVar } from "../../../../utils/theme";
import { Chart } from "chart.js";
import "../../../../lib/chartSetup";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { EmptyState, History } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function CumulativeAttendanceChart({ stats }: { stats: AttendanceStats }) {
  const { t } = useNamespace('analytics');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const p700 = getPrimary(700);
    if (!canvasRef.current || stats.perSession.length === 0) {
      chartRef.current?.destroy();
      chartRef.current = null;
      return;
    }

    const sessions = stats.perSession.map((s) => t("charts.cumulative.session", { number: s.sessionNumber }));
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
          label: t("charts.cumulative.dataset"),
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
          tooltip: { callbacks: { label: (ctx) => t("charts.cumulative.tooltip", { count: ctx.raw as number }) } },
          legend: { position: "top", labels: { color: getCssVar("--color-txt-3"), font: { size: 12 } } },
        },
        scales: {
          y: {
            title: { display: true, text: t("charts.cumulative.yAxis"), color: getCssVar("--color-txt-3") },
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.perSession]);

  if (stats.perSession.length === 0)
    return (
      <EmptyState
        glyph="grades"
        icon={<History size={24} />}
        size="compact"
        surface={false}
        className="h-full min-h-32"
        message={t("charts.cumulative.noData")}
        description={t("charts.cumulative.noDataDescription")}
      />
    );

  return <div className="w-full h-full">
    <canvas ref={canvasRef} className="w-full h-full" />
  </div>;
}
