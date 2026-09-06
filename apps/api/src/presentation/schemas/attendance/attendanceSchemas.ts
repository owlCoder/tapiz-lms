import { z } from "zod";

const id = z.coerce.number().int().positive();

export const attendanceIdParamSchema = z.object({
  id,
});

export const subjectIdQuerySchema = z.object({
  subjectId: id,
});

/**
 * `minSessions` is the suppression threshold: buckets backed by fewer distinct sessions are
 * omitted from the heatmap instead of being rendered as if they were a trend. Capped at 10 so
 * a caller cannot ask for a threshold that would blank the whole grid, and floored at 1 (=
 * "show everything", an explicit opt-out rather than a silently disabled rule).
 */
export const attendanceHeatmapQuerySchema = z.object({
  subjectId: id,
  minSessions: z.coerce.number().int().min(1).max(10).optional().default(2),
});

export const allAttendanceQuerySchema = z.object({
  subjectId: id,
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
});

export const attendanceStudentStatsQuerySchema = z.object({
  subjectId: id,
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  search: z.string().trim().optional(),
  sortKey: z.string().trim().optional().default("index"),
  sortDir: z.enum(["asc", "desc"]).optional().default("asc"),
  absenceThreshold: z.coerce.number().int().min(0).optional().default(5),
});

export const sessionIdParamSchema = z.object({
  sessionId: id,
});

export const scanAttendanceBodySchema = z.object({
  sessionId: id,
  token: z.string().trim().min(1),
});

export const scanStudentBodySchema = z.object({
  sessionId: id,
  studentToken: z.string().trim().min(1),
});

export const manualAttendanceBodySchema = z.object({
  subjectId: id,
  studentId: id,
  sessionId: id,
});

/** Largest realistic single-subject enrollment, matching `MAX_IMPORT_ROWS` in `StudentImportService`. */
const MAX_BULK_STUDENT_IDS = 300;

export const manualBulkAttendanceBodySchema = z.object({
  subjectId: id,
  sessionId: id,
  studentIds: z.array(id).min(1).max(MAX_BULK_STUDENT_IDS),
});
