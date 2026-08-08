/** Academic years start on October 1, matching retention and timetable conventions. */
function academicYearStart(label: string): Date | null {
  const match = /^(\d{4})\/(\d{4})$/.exec(label);
  if (!match || Number(match[2]) !== Number(match[1]) + 1) return null;
  return new Date(Date.UTC(Number(match[1]), 9, 1));
}

export function academicYearShiftDays(sourceAcademicYear: string, targetAcademicYear: string): number {
  const source = academicYearStart(sourceAcademicYear);
  const target = academicYearStart(targetAcademicYear);
  if (!source || !target) return 0;
  return Math.round((target.getTime() - source.getTime()) / 86_400_000);
}

export function shiftTemplateDeadline(value: Date | null, days: number, shouldShift: boolean): Date | null {
  if (!value || !shouldShift || days === 0) return value;
  return new Date(value.getTime() + days * 86_400_000);
}
