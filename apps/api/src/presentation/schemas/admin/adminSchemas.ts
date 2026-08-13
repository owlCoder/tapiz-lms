import { z } from "zod";
import { passwordSchema } from "../auth/authSchemas";

const id = z.coerce.number().int().positive();

export const createFacultyManagerSchema = z.object({
  facultyId: z.number().int().positive(),
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  password: passwordSchema,
});

export const updateFacultyManagerSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  email: z.string().email().optional(),
  isActive: z.boolean().optional(),
});

export const activateSchema = z.object({
  isActive: z.boolean(),
});

export const updateInstitutionSchema = z.object({
  universityId: z.number().int().nullable().optional(),
  facultyId: z.number().int().nullable().optional(),
  departmentId: z.number().int().nullable().optional(),
  chairId: z.number().int().nullable().optional(),
});

export const updateStudentFacultySchema = z.object({
  universityId: z.number().int().nullable().optional(),
  facultyId: z.number().int().nullable().optional(),
});

export const createUniversitySchema = z.object({
  name: z.string().min(1).max(100),
  shortName: z.string().min(1).max(20),
  city: z.string().max(100).nullable().optional(),
});

const retentionMonths = z.int().min(1).max(120).nullable().optional();

export const updateUniversitySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  shortName: z.string().min(1).max(20).optional(),
  city: z.string().max(100).nullable().optional(),
  isActive: z.boolean().optional(),
  notificationRetentionMonths: retentionMonths,
  activityLogRetentionMonths: retentionMonths,
  auditLogRetentionMonths: retentionMonths,
  officeHoursRetentionMonths: retentionMonths,
  quizAttemptPayloadRetentionMonths: retentionMonths,
});

export const uploadFacultyLogoSchema = z.object({
  logoBase64: z.string().min(1),
});

export const idParamSchema = z.object({
  id,
});

export const facultyIdParamSchema = z.object({
  facId: id,
});

export const pagedEntityQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  search: z.string().trim().optional(),
  universityId: z.coerce.number().int().positive().optional(),
  facultyId: z.coerce.number().int().positive().optional(),
});

export const studentPagedQuerySchema = pagedEntityQuerySchema.extend({
  smer: z.string().trim().optional(),
});

export const facultiesByUniversityQuerySchema = z.object({
  universityId: z.coerce.number().int().positive(),
});
