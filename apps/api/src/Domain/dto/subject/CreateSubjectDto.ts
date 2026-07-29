export interface CreateSubjectDto {
  name: string;
  code: string;
  academicYear?: string;
  absenceThreshold?: number;
  sessionTypeLimits?: Record<string, number>;
  weeklyHours?: Record<string, number>;
  minAttendancePct?: number | null;
  qrRotateIntervalSec?: number | null;
  allowSelfEnrollment?: boolean;
  smer?: string;
  departmentId?: number | null;
  studyProgramId?: number | null;
}
