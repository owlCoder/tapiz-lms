export interface SubjectBackupDto {
  version: 1;
  exportedAt: string;
  subject: {
    name: string;
    code: string;
    absenceThreshold: number;
  };
  enrolledStudents: {
    id: number;
    firstName: string;
    lastName: string;
    indexNumber: number;
    email: string;
    smer: string;
    enrollmentYear: number;
  }[];
  sessions: {
    sessionNumber: number;
    createdAt: string;
    attendances: {
      studentId: number;
      recordedAt: string;
    }[];
  }[];
  scoreSheets: {
    name: string;
    academicYear: string;
    columns: {
      name: string;
      type: string;
      formula: string | null;
      position: number;
      maxPoints: number | null;
      isHidden: boolean;
    }[];
    rows: {
      position: number;
      studentId: number | null;
      studentName: string | null;
      indexNumber: string | null;
      transferredFromYear: string | null;
      cells: {
        columnIndex: number;
        value: string | null;
      }[];
    }[];
  }[];
}

export interface RestoreResult {
  subjectId: number;
  enrolledStudents: number;
  sessionsRestored: number;
  attendancesRestored: number;
  scoreSheetsRestored: number;
  warnings: string[];
}
