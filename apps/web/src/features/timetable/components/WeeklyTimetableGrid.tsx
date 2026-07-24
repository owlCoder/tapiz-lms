import { useTranslation } from "react-i18next";
import type { TimetableEntryWithNamesDto } from "@tapizlabs/sdk/timetable";
import { Button, EmptyState, Skeleton, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

const DAYS = [1, 2, 3, 4, 5, 6, 7];

interface WeeklyTimetableGridProps {
  entries: TimetableEntryWithNamesDto[];
  isLoading: boolean;
  onRequestChange: (entry: TimetableEntryWithNamesDto) => void;
}

export function WeeklyTimetableGrid({ entries, isLoading, onRequestChange }: WeeklyTimetableGridProps) {
  const { t } = useTranslation("timetable");

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <Surface padding="none" className="overflow-hidden">
        <EmptyState icon={<Icon.CalendarMonth size={22} />} message={t("myTimetable.empty")} />
      </Surface>
    );
  }

  const byDay = new Map<number, TimetableEntryWithNamesDto[]>();
  for (const entry of entries) {
    const list = byDay.get(entry.dayOfWeek) ?? [];
    list.push(entry);
    byDay.set(entry.dayOfWeek, list);
  }
  for (const list of byDay.values()) list.sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="space-y-4">
      {DAYS.filter((d) => byDay.has(d)).map((day) => (
        <div key={day} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-txt-3">{t(`day.${day}`)}</h3>
          <div className="space-y-2">
            {byDay.get(day)!.map((entry) => (
              <Surface key={entry.id} padding="sm" className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-txt-1">{entry.subjectName}</span>
                    <span className="text-xs text-txt-4">{t(`sessionType.${entry.sessionType}`)}</span>
                  </div>
                  <p className="text-xs text-txt-3">
                    {entry.startTime.slice(0, 5)}–{entry.endTime.slice(0, 5)} · {entry.roomName ?? t("table.noRoom")}
                    {entry.groupLabel ? ` · ${entry.groupLabel}` : ""}
                  </p>
                </div>
                <Button type="button" variant="secondary" size="xs" icon={<Icon.Edit size={13} />} onClick={() => onRequestChange(entry)}>
                  {t("myTimetable.requestChange")}
                </Button>
              </Surface>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
