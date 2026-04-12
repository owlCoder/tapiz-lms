export interface SessionRow {
  sessionId: string;
  sessionNumber: number;
  sessionCreatedAt: Date;
  attendanceCount: string;
}

export interface EnrolledRow {
  studentId: string;
  firstName: string;
  lastName: string;
  indexNumber: string;
  smer: string;
  enrollmentYear: string;
  attended: string;
}

export interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}
