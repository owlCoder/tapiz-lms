import { EmptyState, Grid } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { AttendanceHeatmap } from "../../../../shared/models/AttendanceStats";
import { dateLocale } from "../../../../utils/date";

/** Attendance of each weekday and hour that was taught, so a weak timetable slot stands out. */
export function SlotRates({ heatmap }: { heatmap: AttendanceHeatmap }) {
  const { t } = useNamespace("analytics");

  if (heatmap.cells.length === 0) {
    return (
      <EmptyState
        surface={false}
        size="compact"
        icon={<Grid />}
        title={t("charts.heatmap.noData")}
        description={heatmap.suppressedCells > 0
          ? t("charts.heatmap.allSuppressed", { count: heatmap.suppressedCells, min: heatmap.minSessions })
          : undefined}
      />
    );
  }

  const weekdays = t("charts.heatmap.weekdays", { returnObjects: true }) as unknown as string[];
  // The server's bounds cover only the slots it did not suppress, so this names what is shown.
  const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(dateLocale(), { day: "numeric", month: "numeric", year: "numeric" });
  const slots = [...heatmap.cells].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.hour - b.hour);

  return (
    <div>
      <ul className="flex flex-col gap-3">
        {slots.map((slot) => (
          <li key={`${slot.dayOfWeek}:${slot.hour}`}>
            <div className="flex items-baseline gap-2 text-sm">
              <span className="font-semibold text-txt-1">{weekdays?.[slot.dayOfWeek - 1]} {String(slot.hour).padStart(2, "0")}:00</span>
              <span className="min-w-0 flex-1 truncate text-xs text-txt-3">{t("charts.heatmap.sessions", { count: slot.sessionCount })}</span>
              <span className="font-mono font-bold tabular-nums text-txt-1">{slot.attendanceRate}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-300">
              <div className="h-full rounded-full bg-(--tapiz-accent)" style={{ width: `${Math.min(100, slot.attendanceRate)}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {heatmap.windowStart && heatmap.windowEnd && (
        <p className="mt-3 text-xs text-txt-3">{t("charts.heatmap.dateRange", { from: day(heatmap.windowStart), to: day(heatmap.windowEnd) })}</p>
      )}
    </div>
  );
}
