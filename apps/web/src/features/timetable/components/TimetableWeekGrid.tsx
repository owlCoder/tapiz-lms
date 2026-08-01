import { useMemo } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import type { TimetableEntryDto, TimetableSessionType } from "@tapizlabs/sdk/timetable";
import { EmptyState, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import {
  calculateTimetableTimeBounds,
  layoutTimetableDay,
  timetableTimeToMinutes,
} from "../timetableWeekLayout";

/**
 * Two-dimensional week view: days as columns, wall-clock time as the vertical axis. A timetable is
 * read spatially — overlaps, gaps and a lopsided day are visible at a glance here and effectively
 * invisible in the flat row list `TimetableEntriesTable` renders. That table stays as the editing
 * surface; this is the reading surface.
 */

/** Pixels per minute; the adaptive bounds keep the useful portion of a week compact. */
const PX_PER_MIN = 0.9;

/** Per-session-type accent, so the week reads by activity type without a legend lookup. */
const SESSION_ACCENT: Record<TimetableSessionType, string> = {
  lecture: "border-l-primary-300 bg-primary-300/10",
  exercise_computer: "border-l-signal bg-signal/10",
  exercise_auditory: "border-l-ok bg-ok/10",
  other: "border-l-txt-4 bg-txt-4/10",
};

function formatHour(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:00`;
}

/**
 * Lays entries of one day out side by side when they overlap in time. Without this an overlapping
 * pair renders stacked and the top one hides the other — exactly the case the FM most needs to see.
 * Columns are assigned greedily: an entry takes the first column whose last entry has already
 * ended.
 */
export interface TimetableWeekGridProps {
  entries: TimetableEntryDto[];
  isLoading: boolean;
  /** Resolvers supplied by the page, which already loads these lookup lists for the table. */
  subjectName: (id: number) => string;
  roomName: (id: number | null) => string;
  /** Entries involved in a conflict — drawn with a danger outline so a clash is impossible to miss. */
  conflictedIds?: Set<number>;
  onSelectEntry?: (entry: TimetableEntryDto) => void;
}

export function TimetableWeekGrid({
  entries,
  isLoading,
  subjectName,
  roomName,
  conflictedIds,
  onSelectEntry,
}: TimetableWeekGridProps) {
  const { t } = useTranslation("timetable");

  const { days, byDay } = useMemo(() => {
    const grouped = new Map<number, TimetableEntryDto[]>();
    for (const entry of entries) {
      const list = grouped.get(entry.dayOfWeek) ?? [];
      list.push(entry);
      grouped.set(entry.dayOfWeek, list);
    }
    // Mon-Fri always render (an empty Wednesday is information); the weekend only when used.
    const visible = [1, 2, 3, 4, 5].concat([6, 7].filter((d) => grouped.has(d)));
    return { days: visible, byDay: grouped };
  }, [entries]);

  const { start: dayStart, end: dayEnd } = useMemo(
    () => calculateTimetableTimeBounds(entries),
    [entries],
  );
  const axisHours = useMemo(
    () => Array.from({ length: (dayEnd - dayStart) / 60 + 1 }, (_, index) => dayStart + index * 60),
    [dayEnd, dayStart],
  );

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (entries.length === 0) {
    return (
      <Surface padding="none" className="overflow-hidden">
        <EmptyState glyph="timetable" icon={<Icon.CalendarMonth size={22} />} message={t("table.empty")} />
      </Surface>
    );
  }

  const gridHeight = (dayEnd - dayStart) * PX_PER_MIN;
  const jsDay = new Date().getDay();
  const currentDay = jsDay === 0 ? 7 : jsDay;

  return (
    <Surface radius="xl" padding="sm" className="overflow-x-auto">
      <div className="flex min-w-208 gap-2">
        {/* Time axis */}
        <div className="relative w-12 shrink-0" style={{ height: gridHeight }} aria-hidden="true">
          {axisHours.map((minutes) => (
            <span
              key={minutes}
              className="absolute -translate-y-1/2 text-2xs tabular-nums text-txt-4"
              style={{ top: (minutes - dayStart) * PX_PER_MIN }}
            >
              {formatHour(minutes)}
            </span>
          ))}
        </div>

        {days.map((day) => {
          const positioned = layoutTimetableDay(byDay.get(day) ?? []);
          const isToday = day === currentDay;
          return (
            <div key={day} className="min-w-0 flex-1">
              <h3
                className={`mb-1 rounded-md py-0.5 text-center text-2xs font-semibold uppercase tracking-wide ${isToday ? "bg-primary-300/10 text-primary-300" : "text-txt-3"}`}
              >
                {t(`day.${day}`)}
              </h3>
              <div
                className={`relative rounded-lg border bg-ink-300/15 ${isToday ? "border-primary-300/35" : "border-border/50"}`}
                style={{ height: gridHeight }}
              >
                {/* Hour rules */}
                {axisHours.slice(1, -1).map((minutes) => (
                  <div
                    key={minutes}
                    className="pointer-events-none absolute inset-x-0 border-t border-border/30"
                    style={{ top: (minutes - dayStart) * PX_PER_MIN }}
                    aria-hidden="true"
                  />
                ))}

                {positioned.map(({ entry, column, columnCount }) => {
                  const start = timetableTimeToMinutes(entry.startTime);
                  const end = timetableTimeToMinutes(entry.endTime);
                  const widthPct = 100 / columnCount;
                  const isInteractive = onSelectEntry != null;
                  const isConflicted = conflictedIds?.has(entry.id) ?? false;
                  const Tag = isInteractive ? "button" : "div";
                  return (
                    <Tag
                      key={entry.id}
                      type={isInteractive ? "button" : undefined}
                      role={isInteractive ? undefined : "group"}
                      onClick={isInteractive ? () => onSelectEntry(entry) : undefined}
                      aria-label={`${subjectName(entry.subjectId)}, ${t(`day.${entry.dayOfWeek}`)}, ${entry.startTime.slice(0, 5)}-${entry.endTime.slice(0, 5)}, ${t(`sessionType.${entry.sessionType}`)}, ${roomName(entry.roomId)}${entry.groupLabel ? `, ${t("table.group")}: ${entry.groupLabel}` : ""}${isConflicted ? `, ${t("conflicts.badge")}` : ""}`}
                      title={`${subjectName(entry.subjectId)} · ${entry.startTime.slice(0, 5)}-${entry.endTime.slice(0, 5)} · ${roomName(entry.roomId)}${isConflicted ? ` · ${t("conflicts.badge")}` : ""}`}
                      className={`absolute overflow-hidden rounded-md border-l-2 px-1.5 py-1 text-left ${SESSION_ACCENT[entry.sessionType]} ${isConflicted ? "ring-1 ring-warn" : ""} ${isInteractive ? "cursor-pointer transition-opacity hover:opacity-80" : ""}`}
                      style={{
                        top: (start - dayStart) * PX_PER_MIN,
                        height: Math.max((end - start) * PX_PER_MIN, 18),
                        left: `${column * widthPct}%`,
                        width: `calc(${widthPct}% - 2px)`,
                      }}
                    >
                      <span className="flex items-center gap-1 text-2xs font-semibold text-txt-1">
                        {isConflicted && <Icon.WarningTriangle size={10} className="shrink-0 text-warn" />}
                        <span className="truncate">{subjectName(entry.subjectId)}</span>
                      </span>
                      <span className="block truncate text-3xs tabular-nums text-txt-3">
                        {entry.startTime.slice(0, 5)}-{entry.endTime.slice(0, 5)} · {roomName(entry.roomId)}
                      </span>
                      <span className="block truncate text-3xs text-txt-4">
                        {t(`sessionType.${entry.sessionType}`)}{entry.groupLabel ? ` · ${entry.groupLabel}` : ""}
                      </span>
                    </Tag>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Session-type legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/40 pt-2.5">
        {(Object.keys(SESSION_ACCENT) as TimetableSessionType[]).map((type) => (
          <span key={type} className="flex items-center gap-1.5 text-2xs text-txt-3">
            <span className={`h-2.5 w-2.5 rounded-xs border-l-2 ${SESSION_ACCENT[type]}`} />
            {t(`sessionType.${type}`)}
          </span>
        ))}
      </div>
    </Surface>
  );
}
