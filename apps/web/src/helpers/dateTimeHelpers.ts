import { Session } from "../models/sessions/Session";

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

export function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "2-digit" });
}
export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" });
}
export function formatDateLong(iso: string) {
  return new Date(iso).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function isActive(s: Session) {
  return s.isActive && new Date() < new Date(s.qrExpiresAt);
}