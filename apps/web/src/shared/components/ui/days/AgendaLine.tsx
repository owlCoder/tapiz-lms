import type { ReactNode } from "react";
import type { DayEventKind } from "../../../models/dayEvents";

const BAR: Record<DayEventKind, string> = {
  session: "bg-ink-300",
  officeHours: "bg-txt-1",
  exam: "bg-cat-violet",
  registration: "bg-cat-violet",
  practical: "bg-signal-400",
  quiz: "bg-signal-400",
  form: "bg-signal-400",
  holiday: "bg-ink-300",
};

interface AgendaLineProps {
  kind: DayEventKind;
  /** Empty for things that have no hour, such as a break. */
  time: string;
  /** Happening today and still worth a look: the bar takes the accent. */
  current?: boolean;
  title: ReactNode;
  detail?: string;
  /** A chip or one button. */
  end?: ReactNode;
}

/** The line of an agenda: when, a coloured bar, what, and how it stands. */
export function AgendaLine({ kind, time, current = false, title, detail, end }: AgendaLineProps) {
  return (
    <li className="grid min-h-13 grid-cols-[3rem_0.25rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 border-dashed border-(--tapiz-card-border) py-2 [&+&]:border-t sm:grid-cols-[3rem_0.25rem_minmax(0,1fr)_auto]">
      <span className="text-right font-mono text-xs font-medium tabular-nums">{time}</span>
      <span aria-hidden="true" className={`h-8 rounded-full ${current ? "bg-(--tapiz-accent)" : BAR[kind]}`} />
      <div className="min-w-0">
        <p className="truncate text-xs-plus font-semibold text-txt-1">{title}</p>
        {detail && <p className="truncate text-xs text-txt-3">{detail}</p>}
      </div>
      {/* On phones the chip or button takes its own line under the text. */}
      <div className="col-start-3 justify-self-start empty:hidden sm:col-start-4 sm:justify-self-end">{end}</div>
    </li>
  );
}
