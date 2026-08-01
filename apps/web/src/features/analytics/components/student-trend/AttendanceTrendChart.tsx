// Bar chart showing attendance grouped into buckets of 4 sessions.
import { Bar } from "react-chartjs-2";
import "../../../../lib/chartSetup";
import { EmptyState, Info } from "@tapizlabs/ui";
import { getCssVar } from "../../../../utils/theme";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Bucket {
  label: string;
  present: number;
  total: number;
}

interface Props {
  buckets: Bucket[];
  barColor: string;
  activeType: string | null;
}

export function AttendanceTrendChart({ buckets, barColor, activeType }: Props) {
  const { t } = useNamespace('analytics');
  if (buckets.length <= 1) {
    return (
      <EmptyState
        glyph="attendance"
        size="compact"
        surface={false}
        className="min-h-28"
        message={t("subjectAttendance.noData")}
      />
    );
  }

  return (
    <div>
      <div className="flex items-center gap-1 mb-2">
        <p className="text-xs text-txt-2">
          {t("subjectAttendance.trendLabel", { type: activeType ? t("subjectAttendance.trendType", { type: activeType }) : "" })}
        </p>
        <div className="relative group">
          <Info size={12} className="text-txt-3 cursor-help" />
          <div className="absolute bottom-full left-0 mb-1 w-52 p-1.5 text-3xs opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10" style={{ background: "var(--color-ink-400)", color: "var(--color-txt-1)", border: "1px solid var(--color-border-hi)" }}>
            {activeType
              ? t("subjectAttendance.trendTooltipType", { type: activeType })
              : t("subjectAttendance.trendTooltipAll")}
          </div>
        </div>
      </div>
      <Bar
        data={{
          labels: buckets.map((b) => b.label),
          datasets: [{ label: t("subjectAttendance.present"), data: buckets.map((b) => b.present), backgroundColor: barColor, borderRadius: 4 }],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: true,
          animation: { duration: 300 },
          plugins: { legend: { display: false } },
          scales: {
            y: {
              beginAtZero: true,
              max: Math.max(...buckets.map((b) => b.total)) + 1,
              ticks: { stepSize: 1, color: getCssVar("--color-txt-3") },
              grid: { color: getCssVar("--color-border") },
              border: { color: getCssVar("--color-border-hi") },
            },
            x: {
              ticks: { color: getCssVar("--color-txt-3"), font: { size: 9 } },
              grid: { display: false },
              border: { color: getCssVar("--color-border-hi") },
            },
          },
        }}
      />
    </div>
  );
}
