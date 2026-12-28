import { useNamespace } from "../../../i18n/useNamespace";
import { entriesOnDay, entryColor, isoDay, type CalendarEntry, type CalendarMonthRef } from "../models/calendarEntries";
import type { AcademicCalendarCategory } from "../types";

interface MonthGridProps {
  value: CalendarMonthRef;
  entries: CalendarEntry[];
  categories: AcademicCalendarCategory[];
  today: string;
  selected: string | null;
  onSelect: (day: string) => void;
  className?: string;
  /** The caller names the month itself. */
  hideTitle?: boolean;
}

const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

/** One month; a day takes the colour of what happens on it. */
export function MonthGrid({ value, entries, categories, today, selected, onSelect, className = "", hideTitle = false }: MonthGridProps) {
  const { t } = useNamespace("common");
  const { year, month } = value;
  const blanks = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();

  return (
    <section className={className}>
      {!hideTitle && (
        <h3 className="mb-2 hidden text-sm font-bold text-txt-1 sm:block">
          {t(`academicCalendar.months.${month}`)} {year}
        </h3>
      )}
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="text-3xs font-semibold uppercase text-txt-4">
            {t(`academicCalendar.weekdaysShort.${weekday}`)}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const day = isoDay(new Date(year, month, index + 1, 12));
          const onDay = entriesOnDay(entries, day);
          const color = onDay[0] ? entryColor(onDay[0], categories) : null;
          const weekend = (blanks + index) % 7 >= 5;
          const marks = [
            day === selected ? "ring-2 ring-txt-1" : day === today ? "ring-1 ring-txt-2" : "",
            color ? "font-bold text-txt-1" : weekend ? "text-txt-4" : "text-txt-2",
          ].join(" ");
          return (
            <button
              key={day}
              type="button"
              aria-pressed={day === selected}
              aria-current={day === today ? "date" : undefined}
              title={onDay.map((entry) => entry.title).join(", ") || undefined}
              onClick={() => onSelect(day)}
              className={`relative h-10 cursor-pointer rounded-md text-xs hover:bg-(--tapiz-hover) sm:h-8 ${marks}`}
              style={color ? { backgroundColor: `${color}2e` } : undefined}
            >
              {index + 1}
              {onDay.length > 0 && (
                <span className="absolute inset-x-0 bottom-0.5 flex justify-center gap-0.5">
                  {onDay.slice(0, 3).map((entry) => (
                    <span key={entry.id} className="size-1 rounded-full" style={{ backgroundColor: entryColor(entry, categories) }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
