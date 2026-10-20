/** Calendar date (YYYY-MM-DD) of an instant in the institution's time zone. */
const belgradeDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Belgrade", year: "numeric", month: "2-digit", day: "2-digit" });

export function belgradeDate(at: Date = new Date()): string {
  return belgradeDay.format(at);
}
