import { useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { FilterChip } from "../../../shared/components/ui/FilterChip";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { academicMonths, calendarEntries, entryColor, isoDay, type CalendarEntry } from "../models/calendarEntries";
import type { AcademicCalendarData, AcademicPeriodKind, ReleaseCalendarEntry } from "../types";
import { CalendarEntryList } from "./CalendarEntryList";
import { CalendarReleases } from "./CalendarReleases";
import { CalendarYearPanel } from "./CalendarYearPanel";

export interface AcademicCalendarBoardProps {
  data: AcademicCalendarData | null;
  releases: ReleaseCalendarEntry[];
  academicYear: string;
  isLoading?: boolean;
  canManage: boolean;
  onCreatePeriod: (date?: string) => void;
  onEditEntry: (entry: CalendarEntry) => void;
  onUnscheduleRelease: (release: ReleaseCalendarEntry) => void;
}

export function AcademicCalendarBoard({ data, releases, academicYear, isLoading = false, canManage, onCreatePeriod, onEditEntry, onUnscheduleRelease }: AcademicCalendarBoardProps) {
  const { t } = useNamespace("common");
  const [filter, setFilter] = useState<string | null>(null);
  const [today] = useState(() => isoDay(new Date()));
  const entries = calendarEntries(data);
  const categories = data?.categories ?? [];
  const months = academicMonths(academicYear, entries);
  const todayIndex = months.findIndex((month) => today.startsWith(`${month.year}-${String(month.month + 1).padStart(2, "0")}`));
  const [monthIndex, setMonthIndex] = useState(Math.max(todayIndex, 0));
  const [selected, setSelected] = useState<string | null>(todayIndex >= 0 ? today : null);

  const categoryLabel = (entry: CalendarEntry) =>
    categories.find((category) => category.key === entry.categoryKey)?.label ?? t(`academicCalendar.modal.kinds.${entry.kind as AcademicPeriodKind}`);
  const used = [...new Map(entries.map((entry) => [entry.categoryKey, entry])).values()];
  const active = used.some((entry) => entry.categoryKey === filter) ? filter : null;
  const shown = active ? entries.filter((entry) => entry.categoryKey === active) : entries;

  const select = (day: string) => {
    setSelected(day);
    const index = months.findIndex((month) => day.startsWith(`${month.year}-${String(month.month + 1).padStart(2, "0")}`));
    if (index >= 0) setMonthIndex(index);
  };
  const changeMonth = (index: number) => {
    setMonthIndex(index);
    setSelected(null);
  };

  if (isLoading) return <PageLoadingState />;

  return (
    <div className="space-y-4">
      {used.length > 1 && (
        <div data-help="filters" className="flex flex-wrap gap-2">
          {used.map((entry) => (
            <FilterChip
              key={entry.categoryKey}
              icon={<span className="size-2.5 rounded-full" style={{ backgroundColor: entryColor(entry, categories) }} />}
              label={categoryLabel(entry)}
              active={active === entry.categoryKey}
              onClick={() => setFilter(active === entry.categoryKey ? null : entry.categoryKey)}
            />
          ))}
        </div>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div data-help="list" className="min-w-0 lg:order-2">
          <CalendarEntryList
            entries={shown}
            categories={categories}
            categoryLabel={categoryLabel}
            today={today}
            canManage={canManage}
            onShow={(entry) => select(entry.from)}
            onEdit={onEditEntry}
            onCreate={() => onCreatePeriod()}
          />
        </div>
        <div className="min-w-0">
          <CalendarYearPanel
            months={months}
            monthIndex={Math.min(monthIndex, months.length - 1)}
            onMonthChange={changeMonth}
            entries={shown}
            categories={categories}
            today={today}
            selected={selected}
            onSelect={select}
            canManage={canManage}
            onCreate={onCreatePeriod}
            onEdit={onEditEntry}
          />
        </div>
      </div>
      {releases.length > 0 && <CalendarReleases releases={releases} canManage={canManage} onRemove={onUnscheduleRelease} />}
    </div>
  );
}
