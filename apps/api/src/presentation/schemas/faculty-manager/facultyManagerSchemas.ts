import { z } from "zod";
import { passwordSchema } from "../auth/authSchemas";

const id = z.coerce.number().int().positive();

export const createDepartmentSchema = z.object({
  name: z.string().min(1).max(100),
  shortName: z.string().max(20).optional(),
});

export const updateDepartmentSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  shortName: z.string().max(20).optional(),
});

export const createChairSchema = z.object({
  departmentId: z.number().int().positive(),
  name: z.string().min(1).max(100),
  shortName: z.string().max(20).optional(),
});

export const updateChairSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  shortName: z.string().max(20).optional(),
});

export const createAssistantSchema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  email: z.string().email(),
  password: passwordSchema,
  departmentId: z.number().int().nullable().optional(),
  chairId: z.number().int().nullable().optional(),
});

export const updateAssistantSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  email: z.string().email().optional(),
  departmentId: z.number().int().nullable().optional(),
  chairId: z.number().int().nullable().optional(),
});

export const activateSchema = z.object({
  isActive: z.boolean(),
});

export const createStudyProgramSchema = z.object({
  name: z.string().min(1).max(100),
  shortName: z.string().min(1).max(20),
  fullName: z.string().max(200).optional(),
  englishName: z.string().max(200).optional(),
});

/** Edit form sends the whole set; `fullName`/`englishName` are nullable so they can be cleared. */
export const updateStudyProgramSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  shortName: z.string().min(1).max(20).optional(),
  fullName: z.string().max(200).nullable().optional(),
  englishName: z.string().max(200).nullable().optional(),
});

export const studyProgramActivateSchema = z.object({
  isActive: z.boolean(),
});

export const assignAssistantSchema = z.object({
  assistantId: z.number().int().positive(),
  departmentId: z.number().int().positive(),
});

export const unassignAssistantSchema = z.object({
  assistantId: z.number().int().positive(),
});

export const assignSubjectDepartmentSchema = z.object({
  departmentId: z.number().int().positive().nullable(),
});

export const idParamSchema = z.object({
  id,
});

export const departmentIdParamSchema = z.object({
  deptId: id,
});

/** Optional study-program scope for `fmGetDepartmentSubjects` — used by the timetable generate-version form's auto-populate. */
export const getDepartmentSubjectsQuerySchema = z.object({
  studyProgramId: z.coerce.number().int().positive().optional(),
});
