export interface SessionRow {
  sessionId: string;
  sessionNumber: number;
  sessionType: string; 
  sessionCreatedAt: Date;
  attendanceCount: number;
}

export interface EnrolledRow {
  studentId: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  smer: string;
  enrollmentYear: number;
  attended: number;
}