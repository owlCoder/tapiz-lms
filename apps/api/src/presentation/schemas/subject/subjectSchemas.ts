import { z } from "zod";

const id = z.coerce.number().int().positive();

/**
 * Rotating-QR cadence bounds, duplicated from `shared/config.ts`'s
 * QR_ROTATE_INTERVAL_MIN_SEC / QR_ROTATE_INTERVAL_MAX_SEC rather than imported.
 *
 * `shared/config.ts` reads (and hard-requires) env vars at module load, but this file is
 * pulled into `buildOpenApiDocument.ts`, which must stay runnable standalone with no env /
 * DB — see apps/api/CLAUDE.md's OpenAPI invariant. The two are kept in sync by
 * `subjectQrRotateInterval.test.ts`, which asserts the literals match the config exports.
 */
const QR_ROTATE_INTERVAL_MIN_SEC = 10;
const QR_ROTATE_INTERVAL_MAX_SEC = 300;

const sessionTypeLimitsSchema = z.record(z.string(), z.number().int().min(0)).optional();

/** Weekly teaching-load fond ("fond časova"), keyed by session type — hours/week. */
const weeklyHoursSchema = z.record(z.string(), z.number().int().min(0).max(20)).optional();

const minAttendancePctSchema = z.number().int().min(0).max(100).nullable().optional();

/**
 * Per-subject rotating-QR cadence, in seconds.
 *
 * Bounds mirror `shared/config.ts`'s QR_ROTATE_INTERVAL_MIN_SEC / QR_ROTATE_INTERVAL_MAX_SEC:
 * below 10s the code can be swapped while a phone camera in a big room is still focusing
 * (legitimate scans start failing); above 300s it would outlive the session itself
 * (QR_EXPIRY_SEC default), turning the rolling QR into a static one and defeating its
 * anti-sharing purpose. `null` clears the override and falls back to the global default.
 */
const qrRotateIntervalSecSchema = z
  .number()
  .int()
  .min(QR_ROTATE_INTERVAL_MIN_SEC)
  .max(QR_ROTATE_INTERVAL_MAX_SEC)
  .nullable()
  .optional();

export const createSubjectSchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().min(1).max(20),
  academicYear: z.string().optional(),
  absenceThreshold: z.number().int().min(0).optional(),
  sessionTypeLimits: sessionTypeLimitsSchema,
  weeklyHours: weeklyHoursSchema,
  minAttendancePct: minAttendancePctSchema,
  qrRotateIntervalSec: qrRotateIntervalSecSchema,
  smer: z.string().optional(),
  allowSelfEnrollment: z.boolean().optional(),
  studyProgramId: z.number().int().positive().nullable().optional(),
});

export const createSubjectFromTemplateSchema = createSubjectSchema.extend({
  // Rollover dates must point to one real academic year. Normal subject creation retains its
  // legacy permissive label for backwards compatibility.
  academicYear: z.string().regex(/^(\d{4})\/(\d{4})$/).refine((value) => Number(value.slice(5)) === Number(value.slice(0, 4)) + 1),
  templateSubjectId: id,
  copyAssistantIds: z.array(id).optional().default([]),
  copyMaterials: z.boolean().optional().default(false),
  copySyllabus: z.boolean().optional(),
  copyScoreSheet: z.boolean().optional(),
  copyQuizzes: z.boolean().optional(),
  copyForms: z.boolean().optional(),
  copyPostTemplates: z.boolean().optional(),
  shiftDeadlines: z.boolean().optional(),
});

export const subjectTemplatePreviewParamSchema = z.object({ templateSubjectId: id });
export const subjectTemplatePreviewQuerySchema = z.object({
  academicYear: z.string().regex(/^(\d{4})\/(\d{4})$/).refine((value) => Number(value.slice(5)) === Number(value.slice(0, 4)) + 1),
});

export const updateSubjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  code: z.string().min(1).max(20).optional(),
  academicYear: z.string().optional(),
  absenceThreshold: z.number().int().min(0).optional(),
  sessionTypeLimits: sessionTypeLimitsSchema,
  weeklyHours: weeklyHoursSchema,
  minAttendancePct: minAttendancePctSchema,
  qrRotateIntervalSec: qrRotateIntervalSecSchema,
  smer: z.string().optional(),
  allowSelfEnrollment: z.boolean().optional(),
  studyProgramId: z.number().int().positive().nullable().optional(),
});

export const reorderSchema = z.object({
  orderedIds: z.array(z.number().int()).min(1).max(500),
});

export const enrollStudentSchema = z.object({
  studentId: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]),
});

/** Largest realistic single-subject enrollment, matching `MAX_IMPORT_ROWS` in `StudentImportService`. */
const MAX_BULK_ENROLL_STUDENT_IDS = 300;

export const enrollStudentsBulkSchema = z.object({
  studentIds: z.array(z.union([z.number().int().positive(), z.string().regex(/^\d+$/)])).min(1).max(MAX_BULK_ENROLL_STUDENT_IDS),
});

export const addAssistantSchema = z.object({
  assistantId: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]),
});

export const enrollByCodeSchema = z.object({
  code: z.string().trim().min(1).max(12),
});

export const subjectIdParamSchema = z.object({
  subjectId: id,
});

export const idParamSchema = z.object({
  id,
});

export const subjectStudentParamSchema = z.object({
  id,
  studentId: id,
});

export const subjectAssistantParamSchema = z.object({
  id,
  assistantId: id,
});

export const availableStudentsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  smer: z.string().trim().optional(),
  enrollmentYear: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
});

export const enrolledStudentsQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  smer: z.string().trim().optional(),
  enrollmentYear: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
});
