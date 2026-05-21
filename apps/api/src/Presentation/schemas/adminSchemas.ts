import { z } from "zod";

export const createFacultyManagerSchema = z.object({
  facultyId: z.number().int().positive(),
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  password: z.string().min(6),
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

export const updateUniversitySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  shortName: z.string().min(1).max(20).optional(),
  city: z.string().max(100).nullable().optional(),
  isActive: z.boolean().optional(),
});
