import { Button, CalendarMonth, ChevronLeft, ChevronRight, Edit, Panel, Plus } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import { entriesOnDay, entryColor, type CalendarEntry, type CalendarMonthRef } from "../models/calendarEntries";
import type { AcademicCalendarCategory } from "../types";
import { MonthGrid } from "./MonthGrid";

interface CalendarYearPanelProps {
  months: CalendarMonthRef[];
  /** On a phone one month is shown at a time: this one. */
  monthIndex: number;
  onMonthChange: (index: number) => void;
  entries: CalendarEntry[];
  categories: AcademicCalendarCategory[];
  today: string;
  selected: string | null;
  onSelect: (day: string) => void;
  canManage: boolean;
  onCreate: (day: string) => void;
  onEdit: (entry: CalendarEntry) => void;
}

/** The academic year month by month, with what falls on the chosen day. */
export function CalendarYearPanel({ months, monthIndex, onMonthChange, entries, categories, today, selected, onSelect, canManage, onCreate, onEdit }: CalendarYearPanelProps) {
  const { t } = useNamespace("common");
  const onDay = selected ? entriesOnDay(entries, selected) : [];

  return (
    <Panel title={t("academicCalendar.yearTitle")} icon={<CalendarMonth size={16} />}>
      <div data-help="month" className="flex items-center justify-between gap-2 border-t border-(--tapiz-card-border) px-4 py-2 sm:hidden">
        <Button size="sm" variant="secondary" icon={<ChevronLeft size={16} />} aria-label={t("academicCalendar.previousMonth")} disabled={monthIndex === 0} onClick={() => onMonthChange(monthIndex - 1)} />
        <span aria-live="polite" className="text-sm font-bold text-txt-1">
          {t(`academicCalendar.months.${months[monthIndex].month}`)} {months[monthIndex].year}
        </span>
        <Button size="sm" variant="secondary" icon={<ChevronRight size={16} />} aria-label={t("academicCalendar.nextMonth")} disabled={monthIndex >= months.length - 1} onClick={() => onMonthChange(monthIndex + 1)} />
      </div>
      <div className="grid gap-x-6 gap-y-5 border-t border-(--tapiz-card-border) p-4 sm:grid-cols-2 xl:grid-cols-3">
        {months.map((month, index) => (
          <MonthGrid
            key={`${month.year}-${month.month}`}
            value={month}
            entries={entries}
            categories={categories}
            today={today}
            selected={selected}
            onSelect={onSelect}
            className={index === monthIndex ? "" : "hidden sm:block"}
          />
        ))}
      </div>
      {selected && (
        <div aria-live="polite" className="sticky bottom-0 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-(--tapiz-card-border) bg-(--tapiz-card-bg) px-4 py-3">
          <p className="text-sm font-bold text-txt-1">
            {new Date(`${selected}T12:00:00`).toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <ul className="flex min-w-0 flex-1 basis-48 flex-wrap items-center gap-x-4 gap-y-1">
            {onDay.length === 0 && <li className="text-sm text-txt-3">{t("academicCalendar.noneOnDay")}</li>}
            {onDay.map((entry) => (
              <li key={entry.id} className="flex min-w-0 items-center gap-2 text-sm text-txt-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: entryColor(entry, categories) }} />
                <span className="truncate">{entry.title}</span>
                {canManage && <Button size="xs" variant="ghost" icon={<Edit size={13} />} aria-label={`${t("common.edit")}: ${entry.title}`} onClick={() => onEdit(entry)} />}
              </li>
            ))}
          </ul>
          {canManage && (
            <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => onCreate(selected)}>
              {t("academicCalendar.addEntry")}
            </Button>
          )}
        </div>
      )}
    </Panel>
  );
}
