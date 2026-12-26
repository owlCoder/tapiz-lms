import type { AgendaItemDto } from "@tapizlabs/sdk/contracts";

export interface Deadline {
  item: AgendaItemDto;
  /** The moment that matters to the student: when a task closes, or when an appointment starts. */
  due: Date;
}

const CLOSING_KINDS: AgendaItemDto["kind"][] = ["quiz", "practical", "form"];

/** Upcoming obligations from the agenda, soonest first. Past lectures and finished work are left out. */
export function upcomingDeadlines(items: AgendaItemDto[], now: Date): Deadline[] {
  return items
    .filter((item) => item.kind !== "lecture" && item.status !== "closed" && item.status !== "completed")
    .map((item) => ({
      item,
      due: new Date(CLOSING_KINDS.includes(item.kind) ? (item.endsAt ?? item.startsAt) : item.startsAt),
    }))
    .filter((entry) => entry.due.getTime() >= now.getTime())
    .sort((a, b) => a.due.getTime() - b.due.getTime());
}

/** Work that still waits for the student comes before what is already done. */
export function nextDeadline(deadlines: Deadline[]): Deadline | null {
  return (
    deadlines.find((entry) => entry.item.status !== "submitted" && entry.item.status !== "responded") ?? null
  );
}
