import { addDays, isSameDay, startOfDay } from "./days";

export type DayEventKind = "session" | "officeHours" | "exam" | "registration" | "practical" | "quiz" | "form" | "holiday";

/** One dated thing on an overview screen. Each role adds what its own rows need. */
export interface DayEvent {
  id: string;
  kind: DayEventKind;
  at: Date;
  /** Office hours end the same day; a break may last weeks. */
  endsAt: Date | null;
  /** Name of the exam, activity, quiz or break; sessions and office hours have none. */
  title: string;
  subjectName: string | null;
  location: string | null;
  sessionNumber: number | null;
}

/** The events of one day. A break counts on every day it covers. */
export function eventsOn<E extends DayEvent>(events: E[], day: Date): E[] {
  const from = startOfDay(day);
  return events.filter((event) => event.kind === "holiday"
    ? event.at <= from && (event.endsAt ?? event.at) >= from
    : isSameDay(event.at, from));
}

export type AgendaFilter = "all" | "teaching" | "deadlines";

const FILTERS: Record<AgendaFilter, DayEventKind[] | null> = {
  all: null,
  teaching: ["session", "officeHours", "holiday"],
  deadlines: ["exam", "registration", "practical", "quiz", "form"],
};

/** How far ahead the list looks for days that have something on them. */
const HORIZON = 120;

export interface AgendaDay<E extends DayEvent = DayEvent> {
  day: Date;
  events: E[];
}

/**
 * The chosen day, then the next days that have something. A break is listed once, on its first
 * day or on the chosen day when it is already running.
 */
export function agendaDays<E extends DayEvent>(events: E[], from: Date, filter: AgendaFilter, limit = 5): AgendaDay<E>[] {
  const kinds = FILTERS[filter];
  const shown = kinds ? events.filter((event) => kinds.includes(event.kind)) : events;
  const start = startOfDay(from);
  const days: AgendaDay<E>[] = [{ day: start, events: eventsOn(shown, start) }];
  for (let offset = 1; offset <= HORIZON && days.length < limit; offset++) {
    const day = addDays(start, offset);
    const onDay = shown.filter((event) => isSameDay(event.at, day));
    if (onDay.length > 0) days.push({ day, events: onDay });
  }
  return days;
}
