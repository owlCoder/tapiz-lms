export interface CreateSubjectDto {
  name: string;
  code: string;
  academicYear?: string;
  absenceThreshold?: number;
  sessionTypeLimits?: Record<string, number>;
  minAttendancePct?: number | null;
  allowSelfEnrollment?: boolean;
  smer?: string;
  departmentId?: number | null;
}
