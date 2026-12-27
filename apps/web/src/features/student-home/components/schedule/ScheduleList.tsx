import { Calendar, EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { dateLocale } from "../../../../utils/date";
import { AgendaLine } from "../../../../shared/components/ui/days/AgendaLine";
import { isSameDay } from "../../../../shared/models/days";
import { isoDay, type CalendarEntry } from "../../../academic-calendar";
import type { StudentEvent } from "../../models/events";
import { StudentAgendaRow } from "../StudentAgendaRow";

interface ScheduleListProps {
  from: Date;
  today: Date;
  events: StudentEvent[];
  entries: CalendarEntry[];
}

/** What comes on the chosen day and after it, one block per day. */
export function ScheduleList({ from, today, events, entries }: ScheduleListProps) {
  const { t } = useNamespace("dashboard");
  const start = isoDay(from);
  const ahead = events.filter((event) => isoDay(event.at) >= start);
  // A period is listed once: where it starts, or on the chosen day when it is already running.
  const periods = entries
    .filter((entry) => entry.to >= start && entry.kind !== "teaching")
    .map((entry) => ({ entry, day: entry.from > start ? entry.from : start }));
  const days = [...new Set([...ahead.map((event) => isoDay(event.at)), ...periods.map((period) => period.day)])].sort().slice(0, 30);
  const date = (iso: string) => new Date(`${iso}T12:00:00`);
  const short = (iso: string) => date(iso).toLocaleDateString(dateLocale(), { day: "numeric", month: "long" });

  if (days.length === 0) {
    return <EmptyState size="compact" surface={false} icon={<Calendar />} title={t("schedule.emptyTitle")} description={t("schedule.emptyBody")} />;
  }

  return (
    <ul>
      {days.map((iso) => (
        <li key={iso} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-2 border-t border-(--tapiz-card-border) px-3 first:border-t-0">
          <h3 className="pt-3 text-center">
            <span className={`block text-xl font-bold leading-6 tabular-nums ${isSameDay(date(iso), today) ? "text-txt-1" : "text-txt-2"}`}>{date(iso).getDate()}</span>
            <span className="block text-3xs font-semibold uppercase text-txt-3">{date(iso).toLocaleDateString(dateLocale(), { month: "short" })}</span>
            <span className="block text-3xs text-txt-4">{isSameDay(date(iso), today) ? t("overview.today") : date(iso).toLocaleDateString(dateLocale(), { weekday: "short" })}</span>
          </h3>
          <ul>
            {periods.filter((period) => period.day === iso).map(({ entry }) => (
              <AgendaLine
                key={entry.id}
                kind={entry.kind === "exam" ? "exam" : "holiday"}
                time=""
                title={entry.title}
                detail={entry.from === entry.to ? undefined : `${short(entry.from)} – ${short(entry.to)}`}
              />
            ))}
            {ahead.filter((event) => isoDay(event.at) === iso).map((event) => (
              <StudentAgendaRow key={event.id} event={event} today={isSameDay(event.at, today)} />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
