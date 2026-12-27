import { Button, ChevronLeft, ChevronRight } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { dateLocale } from "../../../../utils/date";
import { eventsOn, type DayEvent } from "../../../models/dayEvents";
import { addDays, isSameDay, mondayOf, startOfDay } from "../../../models/days";
import { DayCell } from "./DayCell";

interface DayStripProps {
  today: Date;
  selected: Date;
  /** Weeks moved away from the current one. */
  offset: number;
  events: DayEvent[];
  onSelect: (day: Date) => void;
  onMove: (offset: number) => void;
  onToday: () => void;
}

/** Two weeks, day by day, starting on a Monday; one week on a phone. */
export function DayStrip({ today, selected, offset, events, onSelect, onMove, onToday }: DayStripProps) {
  const { t } = useNamespace("dashboard");
  const start = addDays(mondayOf(today), offset * 7);
  const days = Array.from({ length: 14 }, (_, index) => addDays(start, index));
  // A phone has room for one week: the one that starts today, or the chosen one.
  const first = offset === 0 ? days.findIndex((day) => isSameDay(day, today)) : 0;
  const range = (month: "long" | "short") =>
    [...new Set([days[0], days[13]].map((date) => date.toLocaleDateString(dateLocale(), { month, year: "numeric" })))].join(" – ");

  return (
    <section aria-label={t("overview.days.label")} className="rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-3 shadow-(--tapiz-card-shadow)">
      <div className="mb-2.5 flex items-center gap-2 pl-1">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold first-letter:uppercase">
          <span className="hidden sm:inline">{range("long")}</span>
          <span className="capitalize sm:hidden">{range("short")}</span>
        </h2>
        <Button size="sm" variant="secondary" aria-label={t("overview.days.prev")} title={t("overview.days.prev")} onClick={() => onMove(offset - 1)}><ChevronLeft size={16} /></Button>
        <Button size="sm" variant="secondary" onClick={onToday}>{t("overview.today")}</Button>
        <Button size="sm" variant="secondary" aria-label={t("overview.days.next")} title={t("overview.days.next")} onClick={() => onMove(offset + 1)}><ChevronRight size={16} /></Button>
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 xl:grid-cols-[repeat(14,minmax(0,1fr))]">
        {days.map((day, index) => (
          <div key={day.getTime()} className={index >= first && index < first + 7 ? "grid min-w-0" : "hidden min-w-0 sm:grid"}>
            <DayCell
              day={day}
              events={eventsOn(events, day)}
              state={isSameDay(day, today) ? "today" : day < startOfDay(today) ? "past" : "future"}
              selected={isSameDay(day, selected)}
              onSelect={() => onSelect(day)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
