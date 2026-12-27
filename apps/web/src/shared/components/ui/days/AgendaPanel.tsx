import { Fragment, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Book, Calendar, Hourglass, Panel, Rows3, SegmentedTabs, EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { dateLocale } from "../../../../utils/date";
import { agendaDays, type AgendaFilter, type DayEvent } from "../../../models/dayEvents";
import { addDays, isSameDay } from "../../../models/days";

const FILTERS = [
  { id: "all", icon: <Rows3 size={14} /> },
  { id: "teaching", icon: <Book size={14} /> },
  { id: "deadlines", icon: <Hourglass size={14} /> },
] as const;

interface AgendaPanelProps<E extends DayEvent> {
  events: E[];
  from: Date;
  today: Date;
  /** The row of one event; it differs by role. */
  renderRow: (event: E, today: boolean) => ReactNode;
  /** How many days a phone lists before it points to the full schedule. */
  phoneDays?: number;
  allHref?: string;
}

/** What happens from the chosen day on, grouped by day. */
export function AgendaPanel<E extends DayEvent>({ events, from, today, renderRow, phoneDays, allHref }: AgendaPanelProps<E>) {
  const { t } = useNamespace("dashboard");
  const [filter, setFilter] = useState<AgendaFilter>("all");
  const days = agendaDays(events, from, filter);
  const dayName = (day: Date) => {
    if (isSameDay(day, today)) return t("overview.today");
    if (isSameDay(day, addDays(today, 1))) return t("overview.agenda.tomorrow");
    return day.toLocaleDateString(dateLocale(), { weekday: "long" });
  };

  return (
    <Panel
      title={t("overview.agenda.title")}
      icon={<Calendar size={17} />}
      action={
        <SegmentedTabs
          items={FILTERS.map(({ id, icon }) => ({ id, icon, label: t(`overview.agenda.${id}`) }))}
          activeId={filter}
          onChange={(id) => setFilter(id as AgendaFilter)}
        />
      }
    >
      {days.map(({ day, events: onDay }, index) => (
        <div key={day.getTime()} className={`gap-x-3.5 border-t border-(--tapiz-card-border) px-4 py-2 sm:grid sm:grid-cols-[5.75rem_minmax(0,1fr)] ${phoneDays !== undefined && index >= phoneDays ? "hidden" : "grid"}`}>
          <h3 className="py-2">
            <span className="block text-sm font-bold text-txt-1 first-letter:uppercase">{dayName(day)}</span>
            <span className="block text-xs text-txt-3">{day.toLocaleDateString(dateLocale(), { day: "numeric", month: "short" })}</span>
          </h3>
          {onDay.length === 0 ? (
            <EmptyState size="inline" icon={<Calendar />} title={t("overview.agenda.empty")} className="self-center" />
          ) : (
            <ul>
              {onDay.map((event) => <Fragment key={event.id}>{renderRow(event, isSameDay(day, today))}</Fragment>)}
            </ul>
          )}
        </div>
      ))}
      {allHref && phoneDays !== undefined && days.length > phoneDays && (
        <Link to={allHref} className="flex items-center justify-center gap-2 border-t border-(--tapiz-card-border) px-4 py-3 text-sm font-semibold text-txt-1 sm:hidden">
          {t("overview.agenda.full")}<ArrowRight size={15} aria-hidden />
        </Link>
      )}
    </Panel>
  );
}
