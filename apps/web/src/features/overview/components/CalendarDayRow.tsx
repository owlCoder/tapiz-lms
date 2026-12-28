import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import { AgendaChip } from "../../../shared/components/ui/days/AgendaChip";
import type { CalendarEntry } from "../../academic-calendar";

const DAY_MS = 24 * 60 * 60 * 1000;

/** One entry of the work calendar: its colour, name, dates and how far off it is. */
export function CalendarDayRow({ entry, color, today }: { entry: CalendarEntry; color: string; today: Date }) {
  const { t } = useNamespace("dashboard");
  const from = new Date(`${entry.from}T00:00:00`);
  const to = new Date(`${entry.to}T00:00:00`);
  const day = (date: Date) => date.toLocaleDateString(dateLocale(), { day: "numeric", month: "short" });
  // Whole days; rounding keeps the clock change from losing one.
  const away = Math.round((from.getTime() - today.getTime()) / DAY_MS);

  return (
    <li className="flex items-center gap-3 border-t border-dashed border-(--tapiz-card-border) px-4 py-2.5 first:border-t-0">
      <span aria-hidden="true" className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs-plus font-semibold text-txt-1">{entry.title}</p>
        <p className="truncate text-xs text-txt-3">{entry.from === entry.to ? day(from) : `${day(from)} – ${day(to)}`}</p>
      </div>
      {to >= today && <AgendaChip>{away <= 0 ? t(away === 0 && entry.from === entry.to ? "overview.today" : "overview.calendar.running") : t("overview.calendar.inDays", { count: away })}</AgendaChip>}
    </li>
  );
}
