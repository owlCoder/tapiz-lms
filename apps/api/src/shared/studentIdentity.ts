/**
 * Key for the (smer, indexNumber, enrollmentYear) uniqueness guard.
 *
 * Lives in `shared/` because both the roster-import validator (Application) and the student
 * repository (Infrastructure) build these keys, and they must agree byte-for-byte or a real
 * collision would be reported as a free slot.
 */
export function indexKey(smer: string, indexNumber: number, enrollmentYear: number): string {
  return `${smer.trim().toLowerCase()}|${indexNumber}|${enrollmentYear}`;
}

/** How a student is written on a score sheet row. The quiz flush builds the same two strings in SQL. */
export function scoreRowLabels(student: { lastName: string; firstName: string; smer: string; indexNumber: number; enrollmentYear: number }): { studentName: string; indexNumber: string } {
  return {
    studentName: `${student.lastName} ${student.firstName}`,
    indexNumber: `${student.smer} ${student.indexNumber}/${student.enrollmentYear}`,
  };
}
