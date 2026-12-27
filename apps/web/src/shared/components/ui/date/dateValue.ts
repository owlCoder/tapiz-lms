/** Helpers for the values of date fields: local wall-clock strings, the same shape native inputs use. */

export type DateFieldMode = "date" | "datetime";

export interface DateParts {
  year: number;
  /** 0 = January. */
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/;

const pad = (value: number) => String(value).padStart(2, "0");

export function parseDateValue(value: string | undefined): DateParts | null {
  const match = PATTERN.exec(value ?? "");
  if (!match) return null;
  const [, year, month, day, hour = "0", minute = "0"] = match;
  return { year: Number(year), month: Number(month) - 1, day: Number(day), hour: Number(hour), minute: Number(minute) };
}

/** `YYYY-MM-DD`. */
export function dayKey(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

export function formatDateValue(parts: DateParts, mode: DateFieldMode): string {
  const date = dayKey(parts.year, parts.month, parts.day);
  return mode === "date" ? date : `${date}T${pad(parts.hour)}:${pad(parts.minute)}`;
}
