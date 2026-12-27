import { Button, Edit, StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import type { CalendarEntry } from "../models/calendarEntries";

interface CalendarEntryRowProps {
  entry: CalendarEntry;
  color: string;
  categoryLabel: string;
  today: string;
  canManage: boolean;
  onShow: (entry: CalendarEntry) => void;
  onEdit: (entry: CalendarEntry) => void;
}

const asDate = (day: string) => new Date(`${day}T12:00:00`);

/** A period or a non-working day: its name, when it is and how far off. */
export function CalendarEntryRow({ entry, color, categoryLabel, today, canManage, onShow, onEdit }: CalendarEntryRowProps) {
  const { t } = useNamespace("common");
  const format = new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" });
  const dates = entry.from === entry.to
    ? format.format(asDate(entry.from))
    : `${format.format(asDate(entry.from))} – ${format.format(asDate(entry.to))}`;
  const running = entry.from <= today && entry.to >= today;
  const inDays = Math.round((asDate(entry.from).getTime() - asDate(today).getTime()) / 86_400_000);

  return (
    <li className="flex items-stretch gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
      <span className="w-1 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <button type="button" onClick={() => onShow(entry)} className="min-w-0 flex-1 cursor-pointer text-left">
        <span className="block text-sm font-semibold text-txt-1">{entry.title}</span>
        <span className="block text-xs text-txt-3">{dates} · {categoryLabel}</span>
      </button>
      <span className="flex shrink-0 items-center gap-2">
        {running && <StatusBadge variant="success" label={t("academicCalendar.now")} />}
        {inDays > 0 && inDays <= 60 && <StatusBadge variant="pending" label={t("academicCalendar.inDays", { count: inDays })} />}
        {canManage && <Button size="xs" variant="ghost" icon={<Edit size={13} />} aria-label={`${t("common.edit")}: ${entry.title}`} onClick={() => onEdit(entry)} />}
      </span>
    </li>
  );
}
