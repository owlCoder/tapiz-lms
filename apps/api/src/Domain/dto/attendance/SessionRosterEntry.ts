export interface SessionRosterEntry {
  student: { id: number; firstName: string; lastName: string; indexNumber: number; enrollmentYear: number; smer: string };
  recordedAt: string;
}

export interface PendingRosterScan { studentId: number; recordedAt: string }
