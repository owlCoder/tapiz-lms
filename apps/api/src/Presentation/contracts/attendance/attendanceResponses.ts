import { z } from "zod";
import { sessionTypeSchema } from "../session/sessionResponses";

/**
 * Mirrors `Domain/dto/attendance/ScanResult.ts` (returned verbatim by `AttendanceScanService.scan`
 * via `successScan`/`handleAtomicResult` in `attendanceShared.ts`).
 */
export const scanResultSchema = z.object({
  message: z.string(),
  sessionNumber: z.int(),
  recordedAt: z.string(),
});

/** Mirrors `Domain/dto/attendance/StudentQrTokenResult.ts` (issued by `issueStudentQrToken`). */
export const studentQrTokenResultSchema = z.object({
  token: z.string(),
  expiresIn: z.int(),
});

/**
 * Mirrors `Domain/dto/attendance/ScanStudentResult.ts`. Deliberately flat (no `.loose()`, no
 * records, no nested enums) so the Kotlin generator handles it — see the `manualAttendance`
 * codegen note below for the failure class this avoids.
 */
export const scanStudentResultSchema = z.object({
  message: z.string(),
  sessionNumber: z.int(),
  recordedAt: z.string(),
  student: z.object({
    id: z.int(),
    firstName: z.string(),
    lastName: z.string(),
  }),
});

/**
 * Mirrors the `STUDENT_SAFE_COLS` projection in `AttendanceBaseRepository.buildAttendance` —
 * never includes `passwordHash`/`totpSecret`/etc. Used for the `student` field on attendances
 * returned by assistant-facing endpoints (`by-session`, `all`, `manual`, `manual-bulk` is
 * count-only so doesn't use this).
 */
export const attendanceStudentSchema = z.object({
  id: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  smer: z.string(),
  indexNumber: z.int(),
  enrollmentYear: z.int(),
  grupa: z.int().nullable(),
  isActive: z.boolean(),
});

/** Trimmed assistant projection — never expose the full `Assistant` domain object (passwordHash). */
export const attendanceSessionAssistantSchema = z.object({
  id: z.int(),
  firstName: z.string(),
  lastName: z.string(),
});

/**
 * Mirrors the raw `sessions` row as attached by `buildAttendance` (no nested `subject` — that's
 * only populated by `findById`, which is not used by any attendance route response). Matches the
 * legacy handlers' raw `c.json(result.value)` passthrough of the `Attendance` model.
 */
export const attendanceSessionSchema = z.object({
  id: z.int(),
  sessionNumber: z.int(),
  qrToken: z.string(),
  qrExpiresAt: z.string(),
  isActive: z.boolean(),
  sessionType: sessionTypeSchema,
  createdAt: z.string(),
  assistant: attendanceSessionAssistantSchema.optional(),
});

/**
 * Mirrors `Domain/models/Attendance.ts` as returned by `getMyAttendance` (no `student` — only
 * `session`, per `findByStudentAndSubject`'s `buildAttendance(row, undefined, session)` call).
 */
export const myAttendanceItemSchema = z.object({
  id: z.int(),
  session: attendanceSessionSchema,
  recordedAt: z.string(),
});

/** Mirrors `getMyAttendance`'s `{ attendances, totalSessions }` result shape. */
export const myAttendanceResponseSchema = z.object({
  attendances: z.array(myAttendanceItemSchema),
  totalSessions: z.int(),
});

/**
 * Mirrors `Domain/models/Attendance.ts` as returned by `findBySession`/`findAllBySubjectPaged`
 * (both `student` and `session` populated, no nested `subject` on `session`).
 */
export const attendanceWithStudentSchema = z.object({
  id: z.int(),
  student: attendanceStudentSchema,
  session: attendanceSessionSchema,
  recordedAt: z.string(),
});

export const attendanceWithStudentListSchema = z.array(attendanceWithStudentSchema);

/** Mirrors `getAllBySubjectPaged`'s `PageResult<Attendance>` shape. */
export const attendancePageResultSchema = z.object({
  data: attendanceWithStudentListSchema,
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});

/** Mirrors `Domain/dto/attendance/AttendanceStats.ts`. */
export const attendanceStatsSchema = z.object({
  totalStudents: z.int(),
  totalSessions: z.int(),
  totalAttendances: z.int(),
  perSession: z.array(z.object({
    sessionId: z.string(),
    sessionNumber: z.string(),
    sessionType: z.string(),
    count: z.string(),
  })),
  perStudent: z.array(z.object({
    firstName: z.string(),
    lastName: z.string(),
    indexNumber: z.string(),
    smer: z.string(),
    enrollmentYear: z.string(),
    count: z.string(),
  })),
});

/** Mirrors `Domain/dto/attendance/StudentStatsRow.ts`. */
export const studentStatsRowSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  indexNumber: z.string(),
  smer: z.string(),
  enrollmentYear: z.union([z.string(), z.int()]),
  count: z.int(),
  absences: z.int(),
  ratio: z.number(),
  status: z.enum(["Ispunio", "Rizik", "Nedovoljno"]),
});

/** Mirrors `getStudentStatsPaged`'s `PageResult<StudentStatsRow>` shape. */
export const studentStatsPageResultSchema = z.object({
  data: z.array(studentStatsRowSchema),
  total: z.int(),
  page: z.int(),
  limit: z.int(),
  totalPages: z.int(),
});

/** Mirrors `Domain/dto/attendance/AttendanceStats.ts`'s `AttendanceMatrixRow`/`AttendanceMatrix`. */
export const attendanceMatrixRowSchema = z.object({
  studentId: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  indexNumber: z.string(),
  smer: z.string(),
  enrollmentYear: z.string(),
  sessions: z.record(z.string(), z.boolean()),
  totalCount: z.int(),
});

export const attendanceMatrixSchema = z.object({
  sessionNumbers: z.array(z.int()),
  rows: z.array(attendanceMatrixRowSchema),
  totalSessions: z.int(),
  enrolledCount: z.int(),
});

/**
 * Mirrors `manualAdd`'s return value: a single `Attendance` via `saveOrSkipDuplicate`, which
 * populates `student` from `studentRepo.findByIdFull` (an *unrestricted* `select().from(students)`
 * — includes `passwordHash`/`totpSecret`/`totpRecoveryCodes`) and `session` from the full in-memory
 * `Session` (no nested `subject`). The legacy handler does `c.json(result.value, 201)` verbatim, so
 * **today this leaks student auth secrets on the wire** — a pre-existing bug, not introduced by
 * this migration. NOTE: `respond()` sends the original `serialized` payload (not the Zod-parsed/
 * stripped `result.data`) — `schema.safeParse` here only validates shape and does NOT sanitize the
 * response, so this contract is intentionally widened with `.loose()` to byte-for-byte preserve the
 * existing (leaky) behavior rather than silently changing the wire shape in an unrelated "prep"
 * task. Flagged for the reviewer: the real fix is restricting `manualAdd`'s repository read to
 * safe columns, which is a behavior change out of scope here.
 */
export const manualAttendanceResultSchema = z.object({
  id: z.int(),
  student: attendanceStudentSchema.loose(),
  session: attendanceSessionSchema.loose(),
  recordedAt: z.string(),
});

/** Mirrors the legacy `DELETE /:id` handler's `{ message: "Prisustvo obrisano" }` body. */
export const deleteAttendanceMessageSchema = z.object({
  message: z.string(),
});

/**
 * Mirrors `sendSuccess(c, SuccessCode.ATTENDANCES_BULK_ADDED, ...)`'s envelope + `extra` fields
 * for `POST /manual-bulk`: `{ code, params, message, added, duplicates }` where `added`/
 * `duplicates` are the raw id arrays (not just counts) per the legacy handler.
 */
export const manualBulkAttendanceResultSchema = z.object({
  code: z.string(),
  params: z.record(z.string(), z.union([z.string(), z.number()])),
  message: z.string(),
  added: z.array(z.int()),
  duplicates: z.array(z.int()),
});

/** Mirrors `Domain/dto/attendance/AttendanceWeeklyTrend.ts`. */
export const attendanceWeeklyPointSchema = z.object({
  weekStart: z.string(),
  sessionCount: z.int(),
  attendanceCount: z.int(),
  enrolledCount: z.int(),
  avgAttendancePct: z.int(),
});

export const attendanceWeeklyTrendSchema = z.object({
  subjectId: z.int(),
  academicYear: z.string(),
  weeks: z.array(attendanceWeeklyPointSchema),
});

/** Mirrors `Domain/dto/attendance/AttendanceHeatmap.ts`. */
export const attendanceHeatmapCellSchema = z.object({
  /** ISO weekday, 1 = Monday … 7 = Sunday, in `timezone` (not UTC). */
  dayOfWeek: z.int().min(1).max(7),
  hour: z.int().min(0).max(23),
  sessionCount: z.int(),
  attendanceCount: z.int(),
  attendanceRate: z.int(),
});

export const attendanceHeatmapSchema = z.object({
  subjectId: z.int(),
  academicYear: z.string(),
  timezone: z.string(),
  enrolledCount: z.int(),
  minSessions: z.int(),
  suppressedCells: z.int(),
  windowStart: z.string().nullable(),
  windowEnd: z.string().nullable(),
  cells: z.array(attendanceHeatmapCellSchema),
});

/** Mirrors `Domain/dto/attendance/AttendanceSubjectSummary.ts`. */
export const myAllAttendanceSubjectSchema = z.object({
  subjectId: z.int(),
  subjectName: z.string(),
  subjectCode: z.string(),
  attendedCurrentYear: z.int(),
  totalSessionsCurrentYear: z.int(),
  attendedAllTime: z.int(),
  totalSessionsAllTime: z.int(),
});

export const myAllAttendanceResponseSchema = z.object({
  subjects: z.array(myAllAttendanceSubjectSchema),
});
