import { useNamespace } from "../../../i18n/useNamespace";
import { AgendaChip } from "./days/AgendaChip";
import { AgendaLine } from "./days/AgendaLine";

/** Invented days, so the public pages show what a student sees without any real data. */
const DAYS = [
  { day: "today", key: "lab", kind: "session", time: "10:15", chip: true },
  { day: "tomorrow", key: "quiz", kind: "quiz", time: "23:59", chip: false },
  { day: "later", key: "project", kind: "practical", time: "20:00", chip: false },
  { day: "exam", key: "exam", kind: "exam", time: "09:00", chip: true },
] as const;

/** A short list of what comes next, drawn like the agenda of the overview. */
export function ExampleAgenda() {
  const { t } = useNamespace("misc");

  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center justify-between gap-3">
        <p className="text-sm font-bold">{t("exampleDays.title")}</p>
        <span className="rounded-full bg-(--tapiz-accent) px-2.5 py-0.5 text-xs font-semibold text-(--tapiz-on-accent)">{t("exampleDays.badge")}</span>
      </div>
      {DAYS.map(({ day, key, kind, time, chip }) => (
        <div key={day} className="grid gap-x-3 border-t border-(--tapiz-card-border) py-1 first-of-type:border-t-0 sm:grid-cols-[4.75rem_minmax(0,1fr)]">
          <p className="flex items-center pt-2 text-xs font-bold sm:pt-0">{t(`exampleDays.days.${day}`)}</p>
          <ul className="min-w-0">
            <AgendaLine
              kind={kind}
              time={time}
              current={day === "today"}
              title={t(`exampleDays.rows.${key}.title`)}
              detail={t(`exampleDays.rows.${key}.detail`)}
              end={chip ? <AgendaChip>{t(`exampleDays.rows.${key}.chip`)}</AgendaChip> : undefined}
            />
          </ul>
        </div>
      ))}
    </div>
  );
}
