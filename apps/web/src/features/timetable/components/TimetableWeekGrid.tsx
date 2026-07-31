import { useMemo } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import type { TimetableEntryDto, TimetableSessionType } from "@tapizlabs/sdk/timetable";
import { EmptyState, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

/**
 * Two-dimensional week view: days as columns, wall-clock time as the vertical axis. A timetable is
 * read spatially — overlaps, gaps and a lopsided day are visible at a glance here and effectively
 * invisible in the flat row list `TimetableEntriesTable` renders. That table stays as the editing
 * surface; this is the reading surface.
 */

/** Minute-of-day bounds for the drawn axis, matching the solver's 07:00-22:00 teaching window. */
const DAY_START_MIN = 7 * 60;
const DAY_END_MIN = 22 * 60;
/** Pixels per minute — 0.9 keeps a full 15-hour day (810px) on screen without inner scrolling. */
const PX_PER_MIN = 0.9;
const AXIS_HOURS = Array.from(
  { length: (DAY_END_MIN - DAY_START_MIN) / 60 + 1 },
  (_, i) => DAY_START_MIN + i * 60,
);

/** Per-session-type accent, so the week reads by activity type without a legend lookup. */
const SESSION_ACCENT: Record<TimetableSessionType, string> = {
  lecture: "border-l-primary-300 bg-primary-300/10",
  exercise_computer: "border-l-signal bg-signal/10",
  exercise_auditory: "border-l-ok bg-ok/10",
  other: "border-l-txt-4 bg-txt-4/10",
};

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function formatHour(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:00`;
}

/**
 * Lays entries of one day out side by side when they overlap in time. Without this an overlapping
 * pair renders stacked and the top one hides the other — exactly the case the FM most needs to see.
 * Columns are assigned greedily: an entry takes the first column whose last entry has already
 * ended.
 */
interface PositionedEntry {
  entry: TimetableEntryDto;
  column: number;
  columnCount: number;
}

function layoutDay(entries: TimetableEntryDto[]): PositionedEntry[] {
  const sorted = [...entries].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  const columnEndTimes: number[] = [];
  const placed: { entry: TimetableEntryDto; column: number }[] = [];

  for (const entry of sorted) {
    const start = toMinutes(entry.startTime);
    let column = columnEndTimes.findIndex((end) => end <= start);
    if (column === -1) {
      column = columnEndTimes.length;
      columnEndTimes.push(0);
    }
    columnEndTimes[column] = toMinutes(entry.endTime);
    placed.push({ entry, column });
  }

  // Entries that share any instant must divide the same width, so the column count is computed per
  // overlap cluster rather than globally — one overlapping pair at 08:00 must not shrink an
  // unrelated single entry at 19:00 to half width.
  return placed.map(({ entry, column }) => {
    const start = toMinutes(entry.startTime);
    const end = toMinutes(entry.endTime);
    const overlapping = placed.filter(
      (p) => toMinutes(p.entry.startTime) < end && toMinutes(p.entry.endTime) > start,
    );
    const columnCount = Math.max(...overlapping.map((p) => p.column + 1));
    return { entry, column, columnCount };
  });
}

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

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (entries.length === 0) {
    return (
      <Surface padding="none" className="overflow-hidden">
        <EmptyState icon={<Icon.CalendarMonth size={22} />} message={t("table.empty")} />
      </Surface>
    );
  }

  const gridHeight = (DAY_END_MIN - DAY_START_MIN) * PX_PER_MIN;

  return (
    <Surface radius="xl" padding="sm" className="overflow-x-auto">
      <div className="flex min-w-208 gap-2">
        {/* Time axis */}
        <div className="relative w-12 shrink-0" style={{ height: gridHeight }} aria-hidden="true">
          {AXIS_HOURS.map((minutes) => (
            <span
              key={minutes}
              className="absolute -translate-y-1/2 text-2xs tabular-nums text-txt-4"
              style={{ top: (minutes - DAY_START_MIN) * PX_PER_MIN }}
            >
              {formatHour(minutes)}
            </span>
          ))}
        </div>

        {days.map((day) => {
          const positioned = layoutDay(byDay.get(day) ?? []);
          return (
            <div key={day} className="min-w-0 flex-1">
              <h3 className="mb-1 text-center text-2xs font-semibold uppercase tracking-wide text-txt-3">
                {t(`day.${day}`)}
              </h3>
              <div
                className="relative rounded-lg border border-border/50 bg-ink-300/15"
                style={{ height: gridHeight }}
              >
                {/* Hour rules */}
                {AXIS_HOURS.slice(1, -1).map((minutes) => (
                  <div
                    key={minutes}
                    className="pointer-events-none absolute inset-x-0 border-t border-border/30"
                    style={{ top: (minutes - DAY_START_MIN) * PX_PER_MIN }}
                    aria-hidden="true"
                  />
                ))}

                {positioned.map(({ entry, column, columnCount }) => {
                  const start = toMinutes(entry.startTime);
                  const end = toMinutes(entry.endTime);
                  const widthPct = 100 / columnCount;
                  const isInteractive = onSelectEntry != null;
                  const isConflicted = conflictedIds?.has(entry.id) ?? false;
                  const Tag = isInteractive ? "button" : "div";
                  return (
                    <Tag
                      key={entry.id}
                      type={isInteractive ? "button" : undefined}
                      onClick={isInteractive ? () => onSelectEntry(entry) : undefined}
                      title={`${subjectName(entry.subjectId)} · ${entry.startTime.slice(0, 5)}-${entry.endTime.slice(0, 5)} · ${roomName(entry.roomId)}${isConflicted ? ` · ${t("conflicts.badge")}` : ""}`}
                      className={`absolute overflow-hidden rounded-md border-l-2 px-1.5 py-1 text-left ${SESSION_ACCENT[entry.sessionType]} ${isConflicted ? "ring-1 ring-warn" : ""} ${isInteractive ? "cursor-pointer transition-opacity hover:opacity-80" : ""}`}
                      style={{
                        top: (start - DAY_START_MIN) * PX_PER_MIN,
                        height: Math.max((end - start) * PX_PER_MIN, 18),
                        left: `${column * widthPct}%`,
                        width: `calc(${widthPct}% - 2px)`,
                      }}
                    >
                      <span className="flex items-center gap-1 text-2xs font-semibold text-txt-1">
                        {isConflicted && <Icon.WarningTriangle size={10} className="shrink-0 text-warn" />}
                        <span className="truncate">{subjectName(entry.subjectId)}</span>
                      </span>
                      <span className="block truncate text-3xs text-txt-3">
                        {entry.startTime.slice(0, 5)} · {roomName(entry.roomId)}
                      </span>
                      {entry.groupLabel !== "" && (
                        <span className="block truncate text-3xs text-txt-4">{entry.groupLabel}</span>
                      )}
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
