export {
  FLUSH_THRESHOLD,
  pendingKey,
  sessionsSetKey,
  sessionPendingSetKey,
  dedupKey,
  atomicScan,
  hasPendingOrCommitted,
  type PendingAttendance,
  type AtomicScanResult,
  type AtomicScanParams,
} from "./attendanceScan";

export {
  FLUSH_INTERVAL_MS,
  configureAttendanceBuffer,
  flushForSession,
  flushAll,
  pendingCountForSession,
  startAttendanceFlushWorker,
  stopAttendanceFlushWorker,
} from "./attendanceFlush";
