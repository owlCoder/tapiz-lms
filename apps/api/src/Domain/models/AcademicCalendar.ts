export type AcademicCalendarScopeType = "university" | "faculty";
export type AcademicCalendarPeriodKind =
  | "semester"
  | "teaching"
  | "non_working"
  | "make_up"
  | "exam"
  | "important"
  // Kept for compatibility with rows created by the first calendar release.
  | "term"
  | "enrollment"
  | "holiday"
  | "custom";

export interface AcademicCalendarScope { type: AcademicCalendarScopeType; id: number; }

export interface AcademicCalendarPeriod {
  id: number;
  scope: AcademicCalendarScope;
  academicYear: string;
  kind: AcademicCalendarPeriodKind;
  categoryKey: string;
  name: string;
  startsAt: Date;
  endsAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AcademicCalendarCategory {
  key: string;
  label: string;
  color: string;
  sortOrder: number;
  isCustom: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface AcademicCalendarBlackout {
  id: number;
  scope: AcademicCalendarScope;
  name: string;
  reason: string | null;
  startsAt: Date;
  endsAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AcademicCalendar {
  scope: AcademicCalendarScope;
  periods: AcademicCalendarPeriod[];
  blackouts: AcademicCalendarBlackout[];
  categories: AcademicCalendarCategory[];
}
