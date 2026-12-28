import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Button, CalendarMonth, ChevronLeft, ChevronRight, EmptyState, Panel } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import { facultyManagerRoutes } from "../../../app/routing/routeCatalog";
import { entriesOnDay, entryColor, isoDay, type AcademicCalendarCategory, type CalendarEntry } from "../../academic-calendar";
import { MonthGrid } from "../../academic-calendar/components/MonthGrid";
import { CalendarDayRow } from "./CalendarDayRow";

interface WorkCalendarPanelProps {
  entries: CalendarEntry[];
  categories: AcademicCalendarCategory[];
  today: Date;
}

/** How many coming entries are listed beside the month. */
const COMING = 5;
/** A semester or a teaching block would paint every day, so only shorter entries mark the month. */
const LONG_DAYS = 45;

const marksDays = (entry: CalendarEntry) =>
  entry.kind !== "semester" && Date.parse(entry.to) - Date.parse(entry.from) < LONG_DAYS * 24 * 60 * 60 * 1000;

/** The faculty's work calendar: one month, and what comes next or falls on the chosen day. */
export function WorkCalendarPanel({ entries, categories, today }: WorkCalendarPanelProps) {
  const { t } = useNamespace(["dashboard", "common"]);
  const navigate = useNavigate();
  const [shift, setShift] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const todayIso = isoDay(today);
  const first = new Date(today.getFullYear(), today.getMonth() + shift, 1);
  const month = { year: first.getFullYear(), month: first.getMonth() };
  const listed = selected
    ? entriesOnDay(entries, selected)
    : entries.filter((entry) => entry.kind !== "semester" && entry.to >= todayIso).slice(0, COMING);
  const heading = selected
    ? new Date(`${selected}T12:00:00`).toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long" })
    : t("overview.calendar.coming");
  const move = (next: number) => {
    setShift(next);
    setSelected(null);
  };

  return (
    <Panel
      title={t("overview.calendar.title")}
      icon={<CalendarMonth size={17} />}
      action={<Button size="sm" variant="secondary" icon={<ArrowRight size={14} />} onClick={() => navigate(facultyManagerRoutes.academicCalendar)}>{t("overview.calendar.all")}</Button>}
    >
      <div className="grid border-t border-(--tapiz-card-border) sm:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="min-w-0 p-4">
          <div className="mb-2 flex items-center gap-2">
            <p aria-live="polite" className="min-w-0 flex-1 truncate text-sm font-bold text-txt-1">{t(`common:academicCalendar.months.${month.month}`)} {month.year}</p>
            <Button size="xs" variant="ghost" icon={<ChevronLeft size={15} />} aria-label={t("common:academicCalendar.previousMonth")} onClick={() => move(shift - 1)} />
            <Button size="xs" variant="ghost" icon={<ChevronRight size={15} />} aria-label={t("common:academicCalendar.nextMonth")} onClick={() => move(shift + 1)} />
          </div>
          <MonthGrid hideTitle value={month} entries={entries.filter(marksDays)} categories={categories} today={todayIso} selected={selected} onSelect={(day) => setSelected(day === selected ? null : day)} />
        </div>
        <div className="min-w-0 border-t border-(--tapiz-card-border) sm:border-l sm:border-t-0">
          <h3 className="px-4 pb-1 pt-4 text-xs font-semibold text-txt-3 first-letter:uppercase">{heading}</h3>
          {listed.length === 0 ? (
            <div className="px-4 pb-4">
              <EmptyState size="inline" icon={<CalendarMonth />} title={t(selected ? "overview.calendar.freeDay" : "overview.calendar.empty")} />
            </div>
          ) : (
            <ul>
              {listed.map((entry) => <CalendarDayRow key={entry.id} entry={entry} color={entryColor(entry, categories)} today={today} />)}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
}
