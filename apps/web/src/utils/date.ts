// Shared date / time utilities.
import i18n from "../i18n/config";
import { Session } from "../shared/models/Session";

// ── Locale ────────────────────────────────────────────────────────────────────

/** App language → BCP-47 locale used for all date/time formatting. */
const DATE_LOCALES: Record<string, string> = {
  sr: "sr-Latn-RS",
  "sr-Cyrl": "sr-Cyrl-RS",
  en: "en-GB",
  fr: "fr-FR",
  hu: "hu-HU",
};

/** Resolves the formatting locale from the active i18n language. */
export function dateLocale(): string {
  return DATE_LOCALES[i18n.language] ?? "sr-Latn-RS";
}

// ── Formatting ────────────────────────────────────────────────────────────────

/** Full datetime string used in settings / account sections (e.g. "01.05.2025. 14:30"). */
export const formatDateTime = (iso: string | null): string => {
  if (!iso) return "Nikada";
  return new Date(iso).toLocaleString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/** Short date: "01.05.25" */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

/** Long date: "01.05.2025." */
export function formatDateLong(iso: string): string {
  return new Date(iso).toLocaleDateString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Time only: "14:30" */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(dateLocale(), {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Relative time ("just now" / "5 min ago" / "3h ago" / "2d ago"), falls back to a short date past a week. */
export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return i18n.t("common.timeAgoNow", { ns: "common" });
  if (min < 60) return i18n.t("common.timeAgoMinutes", { count: min, ns: "common" });
  const hours = Math.floor(min / 60);
  if (hours < 24) return i18n.t("common.timeAgoHours", { count: hours, ns: "common" });
  const days = Math.floor(hours / 24);
  if (days < 7) return i18n.t("common.timeAgoDays", { count: days, ns: "common" });
  return new Date(iso).toLocaleDateString(dateLocale());
}

// ── Form input helpers ────────────────────────────────────────────────────────

/**
 * Converts a `datetime-local` input value ("2024-01-15T10:00") to a full ISO
 * string with the browser's local UTC offset ("2024-01-15T10:00:00+01:00").
 * Returns null for empty/nullish values so callers can pass the result to the API.
 */
export function localDatetimeToIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  const offset = -d.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return `${value}:00${sign}${hh}:${mm}`;
}

/** Converts an ISO timestamp to a `datetime-local` input value in the user's local time. */
export function isoToLocalDatetimeInput(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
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
