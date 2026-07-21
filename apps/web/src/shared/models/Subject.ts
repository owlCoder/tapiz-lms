export interface Subject {
  id: number;
  name: string;
  code: string;
  academicYear: string;
  sortOrder: number;
  absenceThreshold: number;
  sessionTypeLimits: Record<string, number>;
  /** Optional minimum-attendance % required to sit the exam. Nullable - most subjects don't set it. */
  minAttendancePct: number | null;
  isActive: boolean;
  allowSelfEnrollment: boolean;
  enrollCode?: string | null;
  smer: string;
  createdAt: string;
}
