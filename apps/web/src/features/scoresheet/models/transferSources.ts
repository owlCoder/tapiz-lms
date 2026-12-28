import { courseKey } from "../../../shared/models/courses";

export interface TransferSubject {
  id: number;
  code: string;
  smer?: string | null;
  academicYear: string;
}

/**
 * The subjects whose tables points can be carried from: the same course (code and study programme)
 * as the open table, in its own year or an earlier one, newest first. A subject is one row per
 * academic year, so the course is what ties those rows together.
 */
export function transferSourceSubjects<T extends TransferSubject>(subjects: readonly T[], currentSubjectId: number): T[] {
  const current = subjects.find((subject) => subject.id === currentSubjectId);
  if (!current) return [];
  return subjects
    .filter((subject) => courseKey(subject) === courseKey(current) && subject.academicYear <= current.academicYear)
    .sort((a, b) => b.academicYear.localeCompare(a.academicYear));
}
