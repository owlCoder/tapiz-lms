import type { AcademicCalendarCategory } from "../../../Domain/models/AcademicCalendar";

/** Stable keys keep imports portable between academic years and faculties. */
export const DEFAULT_ACADEMIC_CALENDAR_CATEGORIES: ReadonlyArray<Pick<AcademicCalendarCategory, "key" | "label" | "color" | "sortOrder">> = [
  { key: "semester", label: "Semestar", color: "#2F6FBA", sortOrder: 10 },
  { key: "teaching", label: "Nastava", color: "#2CA58D", sortOrder: 20 },
  { key: "non_working", label: "Neradni dani", color: "#D64550", sortOrder: 30 },
  { key: "make_up", label: "Nadoknade", color: "#E5A93D", sortOrder: 40 },
  { key: "exam", label: "Ispitni rok", color: "#6C5CE7", sortOrder: 50 },
  { key: "important", label: "Važan datum", color: "#168AAD", sortOrder: 60 },
  { key: "custom", label: "Ostalo", color: "#64748B", sortOrder: 70 },
];

export const BUILT_IN_ACADEMIC_CALENDAR_CATEGORY_KEYS = new Set(DEFAULT_ACADEMIC_CALENDAR_CATEGORIES.map(({ key }) => key));
