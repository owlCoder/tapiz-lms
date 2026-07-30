// Attendance rate bucketed by weekday and hour, so structurally weak timetable slots
// (e.g. "Friday 18:00 is always half empty") are visible at a glance.
//
// Rendered as a CSS grid rather than a Chart.js chart: Chart.js has no heatmap/matrix scale
// without an extra plugin, and a grid of cells gives real DOM nodes that carry their own
// text (title attribute + a table view), which is what keeps the reading from being
// colour-alone.
//
// COLOUR SCALE (dataviz best practice, sequential): magnitude gets ONE hue, light to dark,
// lightness-monotone. Never a rainbow / red-amber-green ramp — a multi-hue ramp implies
// categories that do not exist here and breaks down under colour-vision deficiency. The hue is
// the design-system primary token, mixed against the card surface with `color-mix` so the ramp
// stays skin-aware and re-anchors correctly in dark mode instead of being an inverted copy of
// the light one. Because a sequential ramp deliberately spans the lightness band, its steps sit
// close together and colour alone is NOT a sufficient encoding: every cell also carries its
// percentage as text, a native tooltip with the session count, and there is a legend.
import { useMemo } from "react";
import { Info } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { AttendanceHeatmap, AttendanceHeatmapCell } from "../../../../shared/models/AttendanceStats";

interface Props {
  heatmap: AttendanceHeatmap;
}

/** ISO weekday order, Monday first — matches the server's `isodow` bucketing. */
const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

/**
 * Cell fill for an attendance rate. One hue, light to dark, monotone in lightness.
 * `color-mix` against the card surface keeps the low end readable on both themes without a
 * separate dark ramp, and keeps the hue on whatever skin the user picked.
 */
function cellBackground(rate: number): string {
  // 12% floor so an occupied-but-empty slot still reads as a cell rather than a hole in the grid.
  const weight = Math.round(12 + (Math.max(0, Math.min(100, rate)) / 100) * 78);
  return `color-mix(in srgb, var(--color-primary-300) ${weight}%, var(--tapiz-bg-surface))`;
}

/**
 * Text colour flips to the inverse ink once the fill is dark enough to fail contrast against
 * normal body ink. The threshold is where the mix crosses roughly half saturation.
 */
function cellTextClass(rate: number): string {
  return rate >= 55 ? "text-ink-000" : "text-txt-1";
}

export function AttendanceHeatmapChart({ heatmap }: Props) {
  const { t, i18n } = useNamespace("analytics");

  // The grid renders only the weekdays and hours that were actually taught, so nothing in it says
  // WHICH calendar period is on screen. `retentionNotice` above the chart is a fixed sentence about
  // the retention policy, not the observed span, and `academicYear` is subject metadata. Without
  // this line a user cannot tell a full-year grid from one covering a single fortnight.
  //
  // The server accumulates these bounds only over buckets that survived suppression, so this
  // caption always describes the cells that are visible, never the hidden ones.
  const dateRange = useMemo(() => {
    if (!heatmap.windowStart || !heatmap.windowEnd) return null;
    const format = (iso: string) => {
      const parsed = new Date(`${iso}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) return iso;
      return parsed.toLocaleDateString(i18n.language, { day: "2-digit", month: "2-digit", year: "numeric" });
    };
    return t("charts.heatmap.dateRange", { from: format(heatmap.windowStart), to: format(heatmap.windowEnd) });
  }, [heatmap.windowStart, heatmap.windowEnd, i18n.language, t]);

  // Index cells by "day:hour" once, and derive the hour range actually taught so the grid does
  // not render 24 mostly-empty columns for a subject that only ever meets between 08:00 and 20:00.
  const { byKey, hours } = useMemo(() => {
    const map = new Map<string, AttendanceHeatmapCell>();
    for (const cell of heatmap.cells) map.set(`${cell.dayOfWeek}:${cell.hour}`, cell);

    const used = heatmap.cells.map((cell) => cell.hour);
    const from = used.length > 0 ? Math.min(...used) : 8;
    const to = used.length > 0 ? Math.max(...used) : 20;
    const range: number[] = [];
    for (let hour = from; hour <= to; hour++) range.push(hour);
    return { byKey: map, hours: range };
  }, [heatmap.cells]);

  if (heatmap.cells.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <Info size={28} className="text-txt-2 mb-2" />
        <p className="text-sm text-txt-3 mt-0.5">{t("charts.heatmap.noData")}</p>
        {heatmap.suppressedCells > 0 && (
          <p className="text-xs text-txt-4 mt-1">
            {t("charts.heatmap.allSuppressed", { count: heatmap.suppressedCells, min: heatmap.minSessions })}
          </p>
        )}
      </div>
    );
  }

  const weekdayLabels = t("charts.heatmap.weekdays", { returnObjects: true }) as unknown as string[];

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full min-w-2xl border-separate border-spacing-0.5">
          <caption className="sr-only">{t("charts.heatmap.tableCaption")}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-16 text-left text-2xs font-medium text-txt-4">
                <span className="sr-only">{t("charts.heatmap.dayColumn")}</span>
              </th>
              {hours.map((hour) => (
                <th key={hour} scope="col" className="text-center text-2xs font-medium text-txt-4">
                  {String(hour).padStart(2, "0")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ISO_WEEKDAYS.map((day, dayIndex) => (
              <tr key={day}>
                <th scope="row" className="pr-2 text-left text-2xs font-medium text-txt-3">
                  {weekdayLabels?.[dayIndex] ?? String(day)}
                </th>
                {hours.map((hour) => {
                  const cell = byKey.get(`${day}:${hour}`);
                  if (!cell) {
                    // Either no class ever ran in this slot, or it was suppressed for having too
                    // few sessions to be a trend. Rendered as an inert blank, never as 0%.
                    return (
                      <td
                        key={hour}
                        className="h-8 rounded-xs border border-border/40 bg-surface-muted/40"
                        aria-label={t("charts.heatmap.emptyCell", {
                          day: weekdayLabels?.[dayIndex] ?? String(day),
                          hour: String(hour).padStart(2, "0"),
                        })}
                      />
                    );
                  }
                  return (
                    <td
                      key={hour}
                      className={`h-8 rounded-xs border border-border/40 text-center text-2xs font-semibold tabular-nums ${cellTextClass(cell.attendanceRate)}`}
                      style={{ backgroundColor: cellBackground(cell.attendanceRate) }}
                      title={t("charts.heatmap.cellTooltip", {
                        day: weekdayLabels?.[dayIndex] ?? String(day),
                        hour: String(hour).padStart(2, "0"),
                        pct: cell.attendanceRate,
                        sessions: cell.sessionCount,
                        attendances: cell.attendanceCount,
                      })}
                    >
                      {cell.attendanceRate}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend: the ramp is sequential, so the legend is a labelled gradient, not swatches. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <div className="flex items-center gap-2">
          <span className="text-2xs text-txt-4">{t("charts.heatmap.legendLow")}</span>
          <span
            className="h-2.5 w-24 rounded-xs border border-border/40"
            style={{
              backgroundImage: `linear-gradient(to right, ${cellBackground(0)}, ${cellBackground(50)}, ${cellBackground(100)})`,
            }}
            aria-hidden="true"
          />
          <span className="text-2xs text-txt-4">{t("charts.heatmap.legendHigh")}</span>
        </div>
        <span className="text-2xs text-txt-4">
          {t("charts.heatmap.legendSuppressed", { min: heatmap.minSessions })}
        </span>
        {dateRange && <span className="text-2xs text-txt-4">{dateRange}</span>}
      </div>
    </div>
  );
}
