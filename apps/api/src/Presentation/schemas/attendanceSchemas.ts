import { z } from "zod";

const id = z.coerce.number().int().positive();

export const attendanceIdParamSchema = z.object({
  id,
});

export const subjectIdQuerySchema = z.object({
  subjectId: id,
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

export const manualBulkAttendanceBodySchema = z.object({
  subjectId: id,
  sessionId: id,
  studentIds: z.array(id).min(1),
});
