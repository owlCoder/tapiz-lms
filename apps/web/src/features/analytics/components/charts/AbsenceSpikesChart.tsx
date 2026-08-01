// Bar chart highlighting sessions with unusually high absence rates.
import { useRef, useEffect } from "react";
import { resolveTotalStudents } from "../../../../utils/math";
import { getCssVar } from "../../../../utils/theme";
import { Chart } from "chart.js";
import "../../../../lib/chartSetup";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { EmptyState, Search, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Props {
  stats: AttendanceStats;
  thresholdPercent?: number;
}

export function AbsenceSpikesChart({ stats, thresholdPercent = 30 }: Props) {
  const { t } = useNamespace('analytics');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const primaryHex = getCssVar("--color-primary-300");
    const totalStudents = resolveTotalStudents(stats.totalStudents);

    if (!canvasRef.current || stats.perSession.length === 0 || totalStudents === 0) {
      chartRef.current?.destroy();
      chartRef.current = null;
      return;
    }

    const sessions = stats.perSession.map((s) => t("charts.absenceSpikes.session", { number: s.sessionNumber }));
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
          label: t("charts.absenceSpikes.dataset"),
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
        maintainAspectRatio: false,
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const raw = ctx.raw as number;
                if (isNaN(raw)) return t("charts.absenceSpikes.tooltipNoData");
                return t("charts.absenceSpikes.tooltip", { pct: raw.toFixed(1), count: Math.round((raw / 100) * totalStudents) });
              },
            },
          },
          legend: { position: "top", labels: { color: getCssVar("--color-txt-3"), font: { size: 12 } } },
        },
        scales: {
          x: {
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
            ticks: { color: getCssVar("--color-txt-3") },
          },
          y: {
            title: { display: true, text: t("charts.absenceSpikes.yAxis"), color: getCssVar("--color-txt-3") },
            min: 0,
            max: 100,
            grid: { color: getCssVar("--color-border") },
            border: { color: getCssVar("--color-txt-3") },
            ticks: { callback: (v) => `${v}%`, color: getCssVar("--color-txt-3") },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); chartRef.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.perSession, stats.totalStudents, thresholdPercent]);

  const totalStudents = resolveTotalStudents(stats.totalStudents);
  if (stats.perSession.length === 0)
    return (
      <EmptyState
        glyph="search"
        icon={<Search size={24} />}
        size="compact"
        surface={false}
        className="h-full min-h-32"
        message={t("charts.absenceSpikes.noData")}
        description={t("charts.absenceSpikes.noDataDescription")}
      />
    );
  if (totalStudents === 0)
    return <EmptyState glyph="people" icon={<Users size={24} />} size="compact" surface={false} className="h-full min-h-32" message={t("charts.absenceSpikes.noStudents")} description={t("charts.absenceSpikes.noStudentsDescription")} />;

  return <canvas ref={canvasRef} height={250} className="w-full" />;
}
