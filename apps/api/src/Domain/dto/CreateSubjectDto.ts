export interface CreateSubjectDto {
  name: string;
  code: string;
  absenceThreshold?: number; // max % of sessions a student can miss (default 30)
}
