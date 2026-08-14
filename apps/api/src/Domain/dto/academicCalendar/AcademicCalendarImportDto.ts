import type { AcademicCalendarCategory } from "../../models/AcademicCalendar";

export interface AcademicCalendarImportPeriod {
  recordType: "period" | "blackout" | "category";
  academicYear: string;
  kind: string;
  categoryKey: string;
  categoryLabel: string;
  categoryColor: string;
  name: string;
  startsAt: Date | null;
  endsAt: Date | null;
  reason: string | null;
}

export interface AcademicCalendarImportSnapshot {
  periods: AcademicCalendarImportPeriod[];
  categories: Array<Pick<AcademicCalendarCategory, "key" | "label" | "color" | "sortOrder">>;
}
