import { addDays, mondayOf } from "../../../shared/models/days";

/** Days in one request. The API takes at most 31, and a month with a clock change is an hour longer. */
const SPAN = 30;
/** Requests that cover the four months the agenda looks ahead. */
const AHEAD = 4;

/**
 * The ranges of the agenda to load: four months from this week, which the accent card and the counts
 * need, and four months from the week the strip shows.
 */
export function agendaRanges(today: Date, offset: number) {
  const base = mondayOf(today);
  const shown = Math.floor((offset * 7) / SPAN);
  const indexes = new Set(Array.from({ length: AHEAD }, (_, index) => [index, shown + index]).flat());
  return [...indexes].map((index) => ({
    start: addDays(base, index * SPAN).toISOString(),
    end: addDays(base, (index + 1) * SPAN).toISOString(),
  }));
}
