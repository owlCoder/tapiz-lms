/** Calendar days in the reader's time zone. */
export function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function mondayOf(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function isSameDay(a: Date, b: Date) {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

export function isWeekend(date: Date) {
  return date.getDay() === 0 || date.getDay() === 6;
}
