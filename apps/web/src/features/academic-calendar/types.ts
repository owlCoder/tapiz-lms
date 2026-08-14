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

export interface AcademicCalendarCopy {
  title: string;
  subtitle: string;
  scopeLabel: string;
  scopeValue: string;
  scopeOptions: Array<{ value: string; label: string }>;
  rangeStartLabel: string;
  rangeEndLabel: string;
  periodsTitle: string;
  periodsEmpty: string;
  periodsAction: string;
  blackoutsTitle: string;
  blackoutsEmpty: string;
  blackoutsAction: string;
  releasesTitle: string;
  releasesEmpty: string;
  releaseTypeLabel: (value: ReleaseCalendarEntry["contentType"]) => string;
  removeLabel: string;
  scheduleLabel: string;
  addEntryLabel: string;
  editLabel: string;
  readOnlyLabel: string;
  academicYearLabel: string;
  academicYearPlaceholder: string;
  overviewLabel: string;
  summary: {
    semesters: string;
    teaching: string;
    nonWorking: string;
    makeUp: string;
    exams: string;
    important: string;
  };
  legendTitle: string;
  kindLabel: (value: AcademicPeriodKind) => string;
  monthLabel: (month: number) => string;
  emptyDescription: string;
  facultyCalendarLabel: string;
  previousYearLabel: string;
  nextYearLabel: string;
  actionsLabel: string;
  importCsvLabel: string;
  exportCsvLabel: string;
  exportPdfLabel: string;
  printPdfLabel: string;
  copyPreviousLabel: string;
  editLegendLabel: string;
  winterSemesterLabel: string;
  summerSemesterLabel: string;
  overviewViewLabel: string;
  examViewLabel: string;
  defineSemesterLabel: string;
  weekdays: string[];
  modal: {
    periodTitle: string;
    blackoutTitle: string;
    releaseTitle: string;
    name: string;
    academicYear: string;
    kind: string;
    semesterStartsAt: string;
    semesterEndsAt: string;
    startsAt: string;
    endsAt: string;
    reason: string;
    contentType: string;
    contentId: string;
    subjectId: string;
    releaseAt: string;
    submit: string;
    cancel: string;
    success: string;
    error: string;
    kindOptions: Record<AcademicPeriodKind, string>;
    contentTypes: Record<ReleaseCalendarEntry["contentType"], string>;
  };
}
