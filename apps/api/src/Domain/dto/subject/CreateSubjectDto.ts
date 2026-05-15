export interface CreateSubjectDto {
  name: string;
  code: string;
  academicYear?: string;
  absenceThreshold?: number;
  allowSelfEnrollment?: boolean;
  smer?: string | null;
}
