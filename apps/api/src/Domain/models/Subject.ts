import { Assistant } from "./Assistant";
import { Session } from "./Session";
import { StudentSubject } from "./StudentSubject";
import { SubjectAssistant } from "./SubjectAssistant";

export class Subject {
  id!: number;
  name!: string;
  code!: string;
  academicYear!: string;
  sortOrder!: number;
  absenceThreshold!: number;
  sessionTypeLimits!: Record<string, number>;
  /** Optional minimum-attendance % required to sit the exam. Nullable — most subjects don't set it. */
  minAttendancePct!: number | null;
  /**
   * Optional rotating-QR cadence in seconds. Nullable — NULL means "inherit the global
   * `QR_ROTATE_INTERVAL_SEC` default", which preserves the pre-existing fixed cadence.
   */
  qrRotateIntervalSec!: number | null;
  isActive!: boolean;
  allowSelfEnrollment!: boolean;
  enrollCode!: string | null;
  smer!: string;
  createdAt!: Date;
  assistant_id!: number;
  assistant!: Assistant;
  /** Optional department link (nullable) for cross-department analytics comparison. */
  departmentId!: number | null;
  /** Weekly teaching-load fond (hours/week), keyed by TimetableSessionType — e.g. { lecture: 2, exercise_auditory: 2 }. */
  weeklyHours!: Record<string, number>;
  /** Optional study-program link (nullable) — drives "auto-include all subjects of this program" in the timetable generate-version form. */
  studyProgramId!: number | null;
  sessions?: Session[];
  studentSubjects?: StudentSubject[];
  subjectAssistants?: SubjectAssistant[];
}
