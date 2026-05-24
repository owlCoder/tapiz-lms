import { z } from "zod";

export const createSubjectSchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().min(1).max(20),
  academicYear: z.string().optional(),
  absenceThreshold: z.number().int().min(0).optional(),
  smer: z.string().optional(),
  allowSelfEnrollment: z.boolean().optional(),
});

export const updateSubjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  code: z.string().min(1).max(20).optional(),
  academicYear: z.string().optional(),
  absenceThreshold: z.number().int().min(0).optional(),
  smer: z.string().optional(),
  allowSelfEnrollment: z.boolean().optional(),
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
