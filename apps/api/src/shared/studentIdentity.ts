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
