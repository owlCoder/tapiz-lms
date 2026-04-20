export function startOfMonth(y: number, m: number) {
  return new Date(y, m, 1);
}

export function daysInMonth(y: number, m: number) {
  return new Date(y, m + 1, 0).getDate();
}

// Monday-first day-of-week (0 = Mon … 6 = Sun)
export function weekdayMon(d: Date) {
  return (d.getDay() + 6) % 7;
}

export const WEEKDAYS = ["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"];

export const MONTH_NAMES = [
  "Januar","Februar","Mart","April","Maj","Jun",
  "Jul","Avgust","Septembar","Oktobar","Novembar","Decembar",
];

export function toDateKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}