export interface Subject {
  id: number;
  name: string;
  code: string;
  academicYear: string;
  sortOrder: number;
  absenceThreshold: number;
  isActive: boolean;
  allowSelfEnrollment: boolean;
  smer: string | null;
  createdAt: string;
}
