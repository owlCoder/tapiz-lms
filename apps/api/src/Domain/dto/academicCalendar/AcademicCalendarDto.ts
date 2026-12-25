import type { AcademicCalendarPeriodKind, AcademicCalendarScope } from "../../models/AcademicCalendar";

export interface CalendarTenant { universityId: number | null; facultyId: number | null; }
export interface AcademicCalendarPeriodInput {
  scope: AcademicCalendarScope;
  academicYear: string;
  kind: AcademicCalendarPeriodKind;
  categoryKey?: string;
  name: string;
  startsAt: Date;
  endsAt: Date;
  actorId: number;
}

export interface AcademicCalendarCategoryInput {
  facultyId: number;
  key: string;
  label: string;
  color: string;
  sortOrder: number;
  actorId: number;
}
export interface AcademicCalendarBlackoutInput {
  scope: AcademicCalendarScope;
  name: string;
  reason?: string | null;
  startsAt: Date;
  endsAt: Date;
  actorId: number;
}
