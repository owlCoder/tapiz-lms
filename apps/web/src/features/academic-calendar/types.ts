export type CalendarScope = { type: "university" | "faculty"; id: number };
export type AcademicPeriodKind =
  | "semester"
  | "teaching"
  | "non_working"
  | "make_up"
  | "exam"
  | "important"
  | "term"
  | "enrollment"
  | "holiday"
  | "custom";
export type AcademicCalendarPeriod = {
  id: number;
  scope: CalendarScope;
  academicYear: string;
  kind: AcademicPeriodKind;
  categoryKey?: string;
  name: string;
  startsAt: string;
  endsAt: string;
};
export type AcademicCalendarBlackout = {
  id: number;
  scope: CalendarScope;
  name: string;
  reason: string | null;
  startsAt: string;
  endsAt: string;
};
export type AcademicCalendarCategory = {
  key: string;
  label: string;
  color: string;
  sortOrder: number;
  isCustom: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};
export type ReleaseCalendarEntry = {
  id: number;
  contentType:
    "material" | "post" | "form" | "quiz" | "practical" | "document" | "deck";
  contentId: number;
  subjectId: number;
  title: string;
  releaseAt: string;
};
export type AcademicCalendarData = {
  scope: CalendarScope;
  periods: AcademicCalendarPeriod[];
  blackouts: AcademicCalendarBlackout[];
  categories?: AcademicCalendarCategory[];
};
