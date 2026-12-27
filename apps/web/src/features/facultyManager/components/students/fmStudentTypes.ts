export interface FMStudentRow {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  smer?: string;
  indexNumber?: number;
  enrollmentYear?: number;
  isActive?: boolean;
  grupa?: number | null;
  createdAt?: string;
}

export function studentIndexLabel(s: FMStudentRow): string | null {
  if (!s.smer) return null;
  return `${s.smer}${s.indexNumber ? ` ${s.indexNumber}` : ""}${s.enrollmentYear ? `/${s.enrollmentYear}` : ""}`;
}
