export interface SessionRow {
  sessionId: string;
  sessionNumber: number;
  sessionType: string; 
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