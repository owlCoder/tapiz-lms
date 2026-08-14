import { BUILT_IN_ACADEMIC_CALENDAR_CATEGORY_KEYS } from "./academicCalendarCategories";
import { validAcademicYear } from "./academicCalendarRules";
import type { AcademicCalendarCategory } from "../../../Domain/models/AcademicCalendar";
import type { AcademicCalendarImportPeriod, AcademicCalendarImportSnapshot } from "../../../Domain/dto/academicCalendar/AcademicCalendarImportDto";
export type { AcademicCalendarImportPeriod, AcademicCalendarImportSnapshot } from "../../../Domain/dto/academicCalendar/AcademicCalendarImportDto";

const HEADER = ["recordType", "academicYear", "kind", "categoryKey", "categoryLabel", "categoryColor", "name", "startsAt", "endsAt", "reason"];
const KEY_RE = /^[a-z][a-z0-9_-]{1,59}$/;
const COLOR_RE = /^#[0-9a-f]{6}$/i;
const PERIOD_KINDS = new Set(["semester", "teaching", "non_working", "make_up", "exam", "important", "term", "enrollment", "holiday", "custom"]);

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') { cell += '"'; i += 1; }
      else quoted = !quoted;
    } else if (char === "," && !quoted) { cells.push(cell); cell = ""; }
    else cell += char;
  }
  if (quoted) throw new Error("CSV sadrži nezatvorene navodnike");
  cells.push(cell);
  return cells;
}

function csvLines(csv: string): string[] {
  const lines: string[] = [];
  let line = "";
  let quoted = false;
  for (let i = 0; i < csv.length; i += 1) {
    const char = csv[i];
    if (char === '"') quoted = !quoted;
    if ((char === "\n" || char === "\r") && !quoted) {
      if (line.trim()) lines.push(line);
      line = "";
      if (char === "\r" && csv[i + 1] === "\n") i += 1;
    } else line += char;
  }
  if (line.trim()) lines.push(line);
  return lines;
}

function required(value: string, field: string, maxLength: number): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) throw new Error(`CSV polje ${field} nije ispravno`);
  return trimmed;
}

function parseDate(value: string, field: string): Date {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error(`CSV datum ${field} nije ispravan`);
  return date;
}

export function parseAcademicCalendarCsv(csv: string, targetAcademicYear: string): AcademicCalendarImportSnapshot {
  if (!validAcademicYear(targetAcademicYear) || csv.length > 5_000_000) throw new Error("CSV zahtev nije ispravan");
  const lines = csvLines(csv);
  if (lines.length < 1 || lines.length > 2_001) throw new Error("CSV ne sadrži ispravno zaglavlje");
  const header = parseCsvLine(lines[0]).map((value) => value.trim());
  if (header.length !== HEADER.length || header.some((value, index) => value !== HEADER[index])) throw new Error("CSV zaglavlje nije podržano");

  const periods: AcademicCalendarImportPeriod[] = [];
  const categories = new Map<string, Pick<AcademicCalendarCategory, "key" | "label" | "color" | "sortOrder">>();
  for (const [index, line] of lines.slice(1).entries()) {
    const row = parseCsvLine(line);
    if (row.length !== HEADER.length) throw new Error(`CSV red ${index + 2} nema očekivan broj kolona`);
    const recordType = required(row[0], "recordType", 20) as "period" | "blackout" | "category";
    if (recordType !== "period" && recordType !== "blackout" && recordType !== "category") throw new Error(`CSV red ${index + 2} ima nepoznat tip zapisa`);
    const academicYear = required(row[1], "academicYear", 9);
    if (academicYear !== targetAcademicYear || !validAcademicYear(academicYear)) throw new Error(`CSV red ${index + 2} pripada drugoj akademskoj godini`);
    const kind = required(row[2] || (recordType === "category" ? "category" : "custom"), "kind", 20);
    if (recordType === "period" && !PERIOD_KINDS.has(kind)) throw new Error(`CSV red ${index + 2} ima nepoznatu vrstu perioda`);
    const categoryKey = required(row[3] || kind, "categoryKey", 60).toLowerCase();
    if (!KEY_RE.test(categoryKey)) throw new Error(`CSV red ${index + 2} ima neispravan ključ kategorije`);
    const categoryLabel = required(row[4], "categoryLabel", 80);
    const categoryColor = required(row[5], "categoryColor", 7);
    if (!COLOR_RE.test(categoryColor)) throw new Error(`CSV red ${index + 2} ima neispravnu boju kategorije`);
    const name = recordType === "category" ? (row[6]?.trim() ?? "") : required(row[6], "name", 200);
    const startsAt = recordType === "category" ? null : parseDate(required(row[7], "startsAt", 64), "startsAt");
    const endsAt = recordType === "category" ? null : parseDate(required(row[8], "endsAt", 64), "endsAt");
    if (startsAt && endsAt && startsAt >= endsAt) throw new Error(`CSV red ${index + 2} ima neispravan raspon datuma`);
    const previous = categories.get(categoryKey);
    const category = { key: categoryKey, label: categoryLabel, color: categoryColor.toUpperCase(), sortOrder: BUILT_IN_ACADEMIC_CALENDAR_CATEGORY_KEYS.has(categoryKey) ? (categoryKey === "semester" ? 10 : 100) : 90 };
    if (previous && (previous.label !== category.label || previous.color !== category.color)) throw new Error(`CSV red ${index + 2} različito definiše istu kategoriju`);
    categories.set(categoryKey, previous ?? category);
    periods.push({ recordType, academicYear, kind, categoryKey, categoryLabel, categoryColor: categoryColor.toUpperCase(), name, startsAt, endsAt, reason: row[9]?.trim() || null });
  }
  return { periods, categories: [...categories.values()] };
}

function csvEscape(value: string | null): string {
  const text = value ?? "";
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function serializeAcademicCalendarCsv(snapshot: { periods: AcademicCalendarImportPeriod[]; categories?: Array<{ key: string; label: string; color: string; sortOrder: number }>; academicYear?: string }): string {
  const rows = [HEADER.join(",")];
  for (const category of snapshot.categories ?? []) rows.push(["category", snapshot.academicYear ?? snapshot.periods[0]?.academicYear ?? "2000/2001", "category", category.key, category.label, category.color, "", "", "", ""].map(csvEscape).join(","));
  for (const item of snapshot.periods) {
    if (item.recordType === "category") continue;
    if (!item.startsAt || !item.endsAt) continue;
    rows.push([item.recordType, item.academicYear, item.kind, item.categoryKey, item.categoryLabel, item.categoryColor, item.name, item.startsAt.toISOString(), item.endsAt.toISOString(), item.reason].map(csvEscape).join(","));
  }
  return `\uFEFF${rows.join("\r\n")}\r\n`;
}
