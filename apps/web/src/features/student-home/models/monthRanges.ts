/** The API answers at most this long at once. */
const LONGEST = 31 * 24 * 60 * 60 * 1000;

/** The shown month and the one after it, so the list runs past the end of the month. */
export function monthRanges(month: Date) {
  return [0, 1].map((offset) => {
    const start = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    const next = new Date(month.getFullYear(), month.getMonth() + offset + 1, 1);
    // A month with a clock change is an hour longer than the API allows.
    const end = new Date(Math.min(next.getTime(), start.getTime() + LONGEST));
    return { start: start.toISOString(), end: end.toISOString() };
  });
}
