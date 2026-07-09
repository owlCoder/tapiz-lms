export interface ScannedStudent {
  id: number;
  firstName: string;
  lastName: string;
}

export interface ScanStudentResult {
  message: string;
  sessionNumber: number;
  recordedAt: Date;
  student: ScannedStudent;
}
