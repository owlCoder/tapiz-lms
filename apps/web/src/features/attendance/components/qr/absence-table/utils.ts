import type { AbsenceStudent } from "../../../../../shared/models/Absence";
import type { SortDir, SortKey } from "./types";

export function formatIndex(student: AbsenceStudent) {
  return `${student.smer} ${student.indexNumber}/${student.enrollmentYear}`;
}

export function sortStudents(students: AbsenceStudent[], key: SortKey, dir: SortDir) {
  return [...students].sort((a, b) => {
    let cmp = 0;
    if (key === "name") cmp = a.lastName.localeCompare(b.lastName, "sr") || a.firstName.localeCompare(b.firstName, "sr");
    if (key === "index") cmp = a.smer.localeCompare(b.smer) || a.enrollmentYear - b.enrollmentYear || a.indexNumber - b.indexNumber;
    if (key === "attendance") cmp = a.attendedSessions - b.attendedSessions;
    return dir === "asc" ? cmp : -cmp;
  });
}
