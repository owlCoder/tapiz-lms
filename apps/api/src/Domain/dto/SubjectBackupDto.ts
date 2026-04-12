export interface SubjectBackupDto {
  version: 2;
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
    passwordHash: string;
    smer: string;
    enrollmentYear: number;
    isActive: boolean;
    twoFactorEnabled: boolean;
  }[];
  sessions: {
    sessionNumber: number;
    createdAt: string;
    attendances: {
      studentId: number; // refers to enrolledStudents[].id (backup-internal id)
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
      studentId: number | null; // refers to enrolledStudents[].id (backup-internal id)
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
  studentsUpserted: number;
  sessionsRestored: number;
  attendancesRestored: number;
  scoreSheetsRestored: number;
}