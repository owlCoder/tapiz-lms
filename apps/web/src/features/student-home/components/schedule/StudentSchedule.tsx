import { useState } from "react";
import { Button, Download, InfoBanner } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ScreenTitle } from "../../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { startOfDay } from "../../../../shared/models/days";
import { downloadCalendar } from "../../../calendar";
import { useStudentSchedule } from "../../hooks/useStudentSchedule";
import { ScheduleList } from "./ScheduleList";
import { ScheduleMonth } from "./ScheduleMonth";

const monthOf = (day: Date) => new Date(day.getFullYear(), day.getMonth(), 1);

/** The student's one place for dates: a month to move through and the list that follows it. */
export function StudentSchedule() {
  const { t } = useNamespace("dashboard");
  const [now] = useState(() => new Date());
  const today = startOfDay(now);
  const [month, setMonth] = useState(() => monthOf(today));
  const [selected, setSelected] = useState(today);
  const schedule = useStudentSchedule(month, now);

  const move = (offset: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    setMonth(next);
    setSelected(next.getTime() === monthOf(today).getTime() ? today : next);
  };

  const exportMonth = () => downloadCalendar(schedule.events.map((event) => ({
    id: event.id,
    title: [event.title || t(`overview.agenda.${event.kind}`, { number: event.sessionNumber }), event.subjectName].filter(Boolean).join(" · "),
    start: event.at,
    ...(event.endsAt ? { end: event.endsAt } : {}),
  })));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
      <ScreenTitle title={t("schedule.title")}>
        <Button variant="secondary" icon={<Download size={16} />} aria-label={t("schedule.export")} title={t("schedule.export")} disabled={schedule.events.length === 0} onClick={exportMonth}>
          <span className="hidden sm:inline">{t("schedule.export")}</span>
        </Button>
      </ScreenTitle>
      {schedule.failed && <InfoBanner variant="warn" text={t("schedule.loadError")} />}

      <div className="grid items-start gap-3 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <ScheduleMonth
          month={month}
          today={today}
          selected={selected}
          events={schedule.events}
          entries={schedule.entries}
          categories={schedule.categories}
          onSelect={setSelected}
          onMonth={move}
          onToday={() => { setMonth(monthOf(today)); setSelected(today); }}
        />
        {/* Beside the month the list scrolls, so the month stays in view; on a phone the page scrolls. */}
        <section data-help="list" aria-label={t("schedule.listLabel")} className="min-h-56 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow) lg:h-[calc(100dvh-11rem)] lg:overflow-y-auto lg:overscroll-contain">
          {schedule.isLoading
            ? <PageLoadingState />
            : <ScheduleList from={selected} today={today} events={schedule.events} entries={schedule.entries} />}
        </section>
      </div>
    </div>
  );
}
