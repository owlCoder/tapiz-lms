import { z } from "zod";

const id = z.coerce.number().int().positive();

const sessionTypeLimitsSchema = z.record(z.string(), z.number().int().min(0)).optional();

/** Weekly teaching-load fond ("fond časova"), keyed by TimetableSessionType — hours/week. */
const weeklyHoursSchema = z.record(z.string(), z.number().int().min(0).max(20)).optional();

const minAttendancePctSchema = z.number().int().min(0).max(100).nullable().optional();

export const createSubjectSchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().min(1).max(20),
  academicYear: z.string().optional(),
  absenceThreshold: z.number().int().min(0).optional(),
  sessionTypeLimits: sessionTypeLimitsSchema,
  weeklyHours: weeklyHoursSchema,
  minAttendancePct: minAttendancePctSchema,
  smer: z.string().optional(),
  allowSelfEnrollment: z.boolean().optional(),
  studyProgramId: z.number().int().positive().nullable().optional(),
});

export const createSubjectFromTemplateSchema = createSubjectSchema.extend({
  templateSubjectId: id,
  copyAssistantIds: z.array(id).optional().default([]),
  copyMaterials: z.boolean().optional().default(false),
});

export const updateSubjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  code: z.string().min(1).max(20).optional(),
  academicYear: z.string().optional(),
  absenceThreshold: z.number().int().min(0).optional(),
  sessionTypeLimits: sessionTypeLimitsSchema,
  weeklyHours: weeklyHoursSchema,
  minAttendancePct: minAttendancePctSchema,
  smer: z.string().optional(),
  allowSelfEnrollment: z.boolean().optional(),
  studyProgramId: z.number().int().positive().nullable().optional(),
});

export const reorderSchema = z.object({
  orderedIds: z.array(z.number().int()).min(1),
});

export const enrollStudentSchema = z.object({
  studentId: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]),
});

export const enrollStudentsBulkSchema = z.object({
  studentIds: z.array(z.union([z.number().int().positive(), z.string().regex(/^\d+$/)])).min(1),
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
