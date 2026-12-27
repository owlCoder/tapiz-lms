import { Button, ChevronLeft, ChevronRight } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { dateLocale } from "../../../../utils/date";
import { addDays, isSameDay, mondayOf } from "../../../../shared/models/days";
import { entriesOnDay, entryColor, isoDay, type AcademicCalendarCategory, type CalendarEntry } from "../../../academic-calendar";
import type { StudentEvent } from "../../models/events";

const DOT: Record<StudentEvent["kind"], string> = {
  session: "bg-txt-3", officeHours: "bg-txt-1", exam: "bg-cat-violet", registration: "bg-cat-violet",
  practical: "bg-signal-400", quiz: "bg-signal-400", form: "bg-signal-400", holiday: "bg-txt-4",
};

interface ScheduleMonthProps {
  month: Date;
  today: Date;
  selected: Date;
  events: StudentEvent[];
  entries: CalendarEntry[];
  categories: AcademicCalendarCategory[];
  onSelect: (day: Date) => void;
  onMonth: (offset: number) => void;
  onToday: () => void;
}

/** One month at a glance: a dot for each thing, a tint for exam periods and days off. */
export function ScheduleMonth({ month, today, selected, events, entries, categories, onSelect, onMonth, onToday }: ScheduleMonthProps) {
  const { t } = useNamespace("dashboard");
  const first = mondayOf(month);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const weeks = Math.ceil(((last.getTime() - first.getTime()) / 86_400_000 + 1) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, index) => addDays(first, index));
  const title = month.toLocaleDateString(dateLocale(), { month: "long", year: "numeric" });

  return (
    <section data-help="month" aria-label={title} className="rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-3 shadow-(--tapiz-card-shadow)">
      <div className="mb-2 flex items-center gap-2 pl-1">
        <h2 className="min-w-0 flex-1 truncate text-base font-semibold text-txt-1 first-letter:uppercase">{title}</h2>
        <Button size="sm" variant="secondary" aria-label={t("schedule.prevMonth")} title={t("schedule.prevMonth")} onClick={() => onMonth(-1)}><ChevronLeft size={16} /></Button>
        <Button size="sm" variant="secondary" onClick={onToday}>{t("overview.today")}</Button>
        <Button size="sm" variant="secondary" aria-label={t("schedule.nextMonth")} title={t("schedule.nextMonth")} onClick={() => onMonth(1)}><ChevronRight size={16} /></Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {days.slice(0, 7).map((day) => (
          <span key={day.getDay()} className="text-3xs font-semibold uppercase text-txt-4">{day.toLocaleDateString(dateLocale(), { weekday: "short" })}</span>
        ))}
        {days.map((day) => {
          if (day.getMonth() !== month.getMonth()) return <span key={day.getTime()} />;
          const onDay = events.filter((event) => isSameDay(event.at, day));
          const period = entriesOnDay(entries, isoDay(day)).find((entry) => entry.kind !== "teaching");
          const color = period ? entryColor(period, categories) : null;
          const isToday = isSameDay(day, today);
          const isSelected = isSameDay(day, selected);
          return (
            <button
              key={day.getTime()}
              type="button"
              onClick={() => onSelect(day)}
              aria-pressed={isSelected}
              aria-current={isToday ? "date" : undefined}
              aria-label={[day.toLocaleDateString(dateLocale(), { day: "numeric", month: "long" }), period?.title, ...onDay.map((event) => event.title || event.subjectName)].filter(Boolean).join(", ")}
              className={`flex h-10 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg text-sm tabular-nums ${isSelected ? "bg-(--tapiz-selected) font-bold text-(--tapiz-selected-fg)" : isToday ? "font-bold text-txt-1 ring-1 ring-inset ring-txt-1" : "text-txt-2 hover:bg-(--tapiz-hover)"}`}
              style={color && !isSelected ? { backgroundColor: `${color}26` } : undefined}
            >
              <span className="leading-none">{day.getDate()}</span>
              <span className="flex h-1.5 gap-0.5">
                {onDay.slice(0, 3).map((event) => (
                  <span key={event.id} className={`size-1.5 rounded-full ${isSelected ? "bg-(--tapiz-accent-light) dark:bg-(--tapiz-selected-fg)" : DOT[event.kind]}`} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
