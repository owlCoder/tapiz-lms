import { useMemo } from "react";
import { Line } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { getDefaultPrimaryColor, resolveEnrolled } from "../../../../utils/comparisonHelpers";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

const AMBER = "var(--color-signal-400)";

export interface TrendCompareChartProps {
  statsA: AttendanceStats;
  statsB: AttendanceStats;
  nameA: string;
  nameB: string;
}

export function TrendCompareChart({ statsA, statsB, nameA, nameB }: TrendCompareChartProps) {
  const { t } = useNamespace("analytics");
  const primaryColor = useMemo(() => getDefaultPrimaryColor(), []);

  const hasData = statsA?.perSession?.length > 0 || statsB?.perSession?.length > 0;

  if (!hasData) {
    return (
      <EmptyState
        glyph="attendance"
        size="compact"
        surface={false}
        className="min-h-36"
        message={t("charts.trendCompare.noData")}
      />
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
