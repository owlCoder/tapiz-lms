export {
  FLUSH_THRESHOLD,
  pendingKey,
  sessionsSetKey,
  sessionPendingSetKey,
  dedupKey,
  atomicScan,
  atomicAssistantScan,
  hasPendingOrCommitted,
  type PendingAttendance,
  type AtomicScanResult,
  type AtomicScanParams,
  type AtomicAssistantScanResult,
  type AtomicAssistantScanParams,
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
