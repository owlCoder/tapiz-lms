export interface Subject {
  id: number;
  name: string;
  code: string;
  academicYear: string;
  sortOrder: number;
  absenceThreshold: number;
  sessionTypeLimits: Record<string, number>;
  /** Weekly teaching-load fond ("fond časova", e.g. { lecture: 2, exercise_auditory: 2 }), keyed by session type. */
  weeklyHours: Record<string, number>;
  /** Optional study-program link (nullable) — drives "auto-include all subjects of this program" in the timetable generate-version form. */
  studyProgramId: number | null;
  /** Optional minimum-attendance % required to sit the exam. Nullable - most subjects don't set it. */
  minAttendancePct: number | null;
  isActive: boolean;
  allowSelfEnrollment: boolean;
  enrollCode?: string | null;
  smer: string;
  createdAt: string;
}
