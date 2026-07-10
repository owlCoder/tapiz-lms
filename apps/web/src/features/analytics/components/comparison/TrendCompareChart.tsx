import { useMemo } from "react";
import { Line } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { getPrimaryColor, resolveEnrolled } from "../../../../utils/comparisonHelpers";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import { BarChart as BarChartIcon } from "@tapizlabs/ui";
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
  const primaryColor = useMemo(() => getPrimaryColor(), []);

  const hasData = statsA?.perSession?.length > 0 || statsB?.perSession?.length > 0;

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12">
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-tint-lavender text-primary-300">
        <BarChartIcon size={20} />
        </span>
        <p className="text-xs text-txt-3 mt-0.5">{t("charts.trendCompare.noData")}</p>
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

