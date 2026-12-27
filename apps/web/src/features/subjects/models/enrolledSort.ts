import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { fullName } from "../../../utils/studentNames";

export type EnrolledSortKey = "name" | "index" | "enrolledAt";

export interface EnrolledSort {
  key: EnrolledSortKey;
  descending: boolean;
}

const COMPARE: Record<EnrolledSortKey, (a: StudentSubject, b: StudentSubject) => number> = {
  name: (a, b) => fullName(a.student).localeCompare(fullName(b.student), "sr-Latn"),
  index: (a, b) => a.student.enrollmentYear - b.student.enrollmentYear || a.student.indexNumber - b.student.indexNumber,
  enrolledAt: (a, b) => a.enrolledAt.localeCompare(b.enrolledAt),
};

export function sortEnrolled(students: StudentSubject[], { key, descending }: EnrolledSort): StudentSubject[] {
  const sorted = [...students].sort(COMPARE[key]);
  return descending ? sorted.reverse() : sorted;
}
