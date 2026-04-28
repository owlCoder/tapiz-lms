// Shared date / time utilities.
import { Session } from "../models/sessions/Session";

// ── Formatting ────────────────────────────────────────────────────────────────

/** Full datetime string used in settings / account sections (e.g. "01.05.2025. 14:30"). */
export const formatDateTime = (iso: string | null): string => {
  if (!iso) return "Nikada";
  return new Date(iso).toLocaleString("sr-RS", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/** Short date: "01.05.25" */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("sr-RS", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

/** Long date: "01.05.2025." */
export function formatDateLong(iso: string): string {
  return new Date(iso).toLocaleDateString("sr-RS", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Time only: "14:30" */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("sr-RS", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ── Calendar helpers ──────────────────────────────────────────────────────────

export function startOfMonth(y: number, m: number): Date {
  return new Date(y, m, 1);
}

export function daysInMonth(y: number, m: number): number {
  return new Date(y, m + 1, 0).getDate();
}

/** Monday-first day-of-week index (0 = Mon … 6 = Sun). */
export function weekdayMon(d: Date): number {
  return (d.getDay() + 6) % 7;
}

/** Stable string key for a Date object: "2025-4-1". */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export const WEEKDAYS = ["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"];

export const MONTH_NAMES = [
  "Januar", "Februar", "Mart", "April", "Maj", "Jun",
  "Jul", "Avgust", "Septembar", "Oktobar", "Novembar", "Decembar",
];

// ── Session helpers ───────────────────────────────────────────────────────────

/** Returns true when a session is currently active (QR not expired). */
export function isActive(s: Session): boolean {
  return s.isActive && new Date() < new Date(s.qrExpiresAt);
}
