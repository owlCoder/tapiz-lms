import { useMemo } from "react";
import { Bar } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { getPrimaryColor } from "../../../../utils/comparisonHelpers";
import type { AttendanceMatrix } from "../../../../shared/models/AttendanceStats";
import { BarChart as BarChartIcon } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

const AMBER = "var(--color-signal-400)";

export interface DistCompareChartProps {
  matrixA: AttendanceMatrix;
  matrixB: AttendanceMatrix;
  nameA: string;
  nameB: string;
}

export function DistCompareChart({ matrixA, matrixB, nameA, nameB }: DistCompareChartProps) {
  const { t } = useNamespace("analytics");
  const primaryColor = useMemo(() => getPrimaryColor(), []);

  const hasData = matrixA?.rows?.length > 0 && matrixB?.rows?.length > 0;

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12">
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-tint-lavender text-primary-300">
        <BarChartIcon size={20} />
        </span>
        <p className="text-xs text-txt-3 mt-0.5">{t("charts.distCompare.noData")}</p>
      </div>
    );
  }

  const toBuckets = (matrix: AttendanceMatrix) => {
    const buckets = Array(5).fill(0);
    matrix.rows.forEach((r) => {
      const p = matrix.totalSessions > 0 ? (r.totalCount / matrix.totalSessions) * 100 : 0;
      buckets[Math.min(4, Math.floor(p / 20))]++;
    });
    return buckets;
  };

  const labels = ["0–20%", "20–40%", "40–60%", "60–80%", "80–100%"];

  return (
    <Bar
      data={{
        labels,
        datasets: [
          { label: nameA, data: toBuckets(matrixA), backgroundColor: primaryColor + "cc", borderRadius: 4 },
          { label: nameB, data: toBuckets(matrixB), backgroundColor: AMBER + "cc", borderRadius: 4 },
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
          tooltip: { callbacks: { label: (ctx) => ` ${t("charts.distCompare.tooltip", { label: ctx.dataset.label, count: ctx.parsed.y })}` } },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: "rgba(148,163,184,0.9)" },
            grid: { color: "rgba(148,163,184,0.2)" },
            border: { color: "rgba(148,163,184,0.9)" },
          },
          x: {
            ticks: { color: "rgba(148,163,184,0.9)", font: { size: 10 } },
            grid: { display: false },
            border: { color: "rgba(148,163,184,0.9)" },
          },
        },
      }}
    />
  );
}

