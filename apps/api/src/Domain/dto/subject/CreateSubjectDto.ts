export interface CreateSubjectDto {
  name: string;
  code: string;
  academicYear?: string;
  absenceThreshold?: number;
  sessionTypeLimits?: Record<string, number>;
  allowSelfEnrollment?: boolean;
  smer?: string;
}
