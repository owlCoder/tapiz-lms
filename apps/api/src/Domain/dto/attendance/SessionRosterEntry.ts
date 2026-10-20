export interface SessionRosterEntry {
  student: { id: number; firstName: string; lastName: string; indexNumber: number; enrollmentYear: number; smer: string };
  recordedAt: string;
}

export interface PendingRosterScan { studentId: number; recordedAt: string }

/**
 * Accepted-but-not-yet-saved scans for one session, plus the health of the flush that saves them.
 * `cacheAvailable: false` means the buffer could not be read — never "nothing is pending".
 */
export interface SessionBufferStatus {
  cacheAvailable: boolean;
  pending: number | null;
  /** Students whose scan was accepted but is not in MySQL yet (empty when the cache is unavailable). */
  pendingStudentIds: number[];
  oldestPendingAt: string | null;
  lastFlushAt: string | null;
  lastFlushError: { at: string; failedSessions: number } | null;
}
