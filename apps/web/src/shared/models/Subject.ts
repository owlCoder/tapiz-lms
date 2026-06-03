export interface Subject {
  id: number;
  name: string;
  code: string;
  academicYear: string;
  sortOrder: number;
  absenceThreshold: number;
  sessionTypeLimits: Record<string, number>;
  isActive: boolean;
  allowSelfEnrollment: boolean;
  smer: string;
  createdAt: string;
}
