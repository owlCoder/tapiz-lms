import { useNamespace } from "../../../../i18n/useNamespace";
import { dateLocale } from "../../../../utils/date";
import type { DayEvent } from "../../../models/dayEvents";
import { isWeekend } from "../../../models/days";

interface DayCellProps {
  day: Date;
  events: DayEvent[];
  state: "past" | "today" | "future";
  selected: boolean;
  onSelect: () => void;
}

/** How many things a day names before it counts the rest. */
const NAMED = 2;

/** A chip from small screens up; on phones a dot, which needs the stronger colour. */
const TONE: Record<DayEvent["kind"], string> = {
  session: "bg-txt-3 sm:bg-ink-300 sm:text-txt-1",
  officeHours: "bg-txt-3 sm:bg-ink-300 sm:text-txt-1",
  exam: "bg-cat-violet sm:bg-(--color-tint-lavender) sm:text-cat-violet",
  practical: "bg-signal-400 sm:bg-(--color-tint-peach) sm:text-signal-400",
  quiz: "bg-signal-400 sm:bg-(--color-tint-peach) sm:text-signal-400",
  form: "bg-signal-400 sm:bg-(--color-tint-peach) sm:text-signal-400",
  registration: "bg-cat-violet sm:bg-(--color-tint-lavender) sm:text-cat-violet",
  holiday: "bg-txt-4 sm:bg-ink-300 sm:text-txt-3",
};

/** One day of the strip: weekday, date and what is on it. Phones show a dot per thing. */
export function DayCell({ day, events, state, selected, onSelect }: DayCellProps) {
  const { t } = useNamespace("dashboard");
  const today = state === "today";
  const named = events.slice(0, events.length > NAMED ? NAMED - 1 : NAMED);
  const label = (event: DayEvent) => t(`overview.days.${event.kind}`, { number: event.sessionNumber });
  const surface = today
    ? "border-transparent bg-(--tapiz-selected) text-(--tapiz-selected-fg)"
    : `${isWeekend(day) ? "border-border" : "border-transparent bg-(--tapiz-bg-soft)"} ${state === "past" ? "opacity-70" : ""}`;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={[day.toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long" }), ...events.map(label)].join(", ")}
      className={`flex h-15 min-w-0 flex-col items-center gap-0.5 overflow-hidden rounded-xl border px-0.5 pb-1.5 pt-2 sm:h-21 sm:px-1 ${surface} ${selected && !today ? "border-txt-1!" : ""}`}
    >
      <span className="text-3xs font-semibold uppercase">{day.toLocaleDateString(dateLocale(), { weekday: "short" })}</span>
      <span className={`text-lg font-bold leading-6 tabular-nums sm:text-xl ${today ? "text-(--tapiz-accent-light) dark:text-(--tapiz-selected-fg)" : ""}`}>{day.getDate()}</span>
      <span className="flex max-w-full justify-center gap-0.5 sm:w-full sm:flex-col">
        {named.map((event) => (
          <span key={event.id} className={`size-1.5 overflow-hidden rounded-full text-center text-3xs font-bold leading-4 sm:h-4 sm:w-full sm:truncate sm:rounded-md sm:px-1 ${today && event.kind === "session" ? "bg-(--tapiz-accent) text-(--tapiz-on-accent)" : TONE[event.kind]}`}>
            <span className="hidden sm:inline">{label(event)}</span>
          </span>
        ))}
        {events.length > named.length && <span className="hidden text-center text-3xs font-bold leading-4 sm:block">+{events.length - named.length}</span>}
      </span>
    </button>
  );
}
