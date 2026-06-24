import { z } from "zod";

const planSchema = z.enum(["starter", "pro", "institution"]);

/** Mirrors `Domain/models/University.ts`. */
export const universitySchema = z.object({
  id: z.number(),
  name: z.string(),
  shortName: z.string(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  contactEmail: z.string().nullable(),
  website: z.string().nullable(),
  plan: planSchema,
  licenseActive: z.boolean().nullable(),
  licenseId: z.number().nullable().optional(),
  licenseExpiresAt: z.string().nullable(),
  licenseUpdatedAt: z.string().nullable(),
  isActive: z.boolean().nullable(),
  createdAt: z.string().nullable(),
});

/** Mirrors `Domain/models/Faculty.ts`. */
export const facultySchema = z.object({
  id: z.number(),
  universityId: z.number(),
  name: z.string(),
  shortName: z.string(),
  city: z.string().nullable(),
  contactEmail: z.string().nullable(),
  website: z.string().nullable(),
  plan: planSchema,
  licenseActive: z.boolean().nullable(),
  licenseId: z.number().nullable().optional(),
  licenseExpiresAt: z.string().nullable(),
  licenseUpdatedAt: z.string().nullable(),
  isActive: z.boolean().nullable(),
  logoUrl: z.string().nullable(),
  createdAt: z.string().nullable(),
});

/** Mirrors `Domain/models/Department.ts`. */
export const departmentSchema = z.object({
  id: z.number(),
  facultyId: z.number(),
  name: z.string(),
  shortName: z.string().nullable(),
  isActive: z.boolean().nullable(),
  createdAt: z.string().nullable(),
});

/** Mirrors `Domain/models/Chair.ts`. */
export const chairSchema = z.object({
  id: z.number(),
  departmentId: z.number(),
  name: z.string(),
  shortName: z.string().nullable(),
  isActive: z.boolean().nullable(),
  createdAt: z.string().nullable(),
});

/** Mirrors `Domain/models/StudyProgram.ts`. */
export const studyProgramSchema = z.object({
  id: z.number(),
  facultyId: z.number(),
  name: z.string(),
  shortName: z.string(),
  fullName: z.string().nullable(),
  englishName: z.string().nullable(),
  isActive: z.boolean().nullable(),
  createdAt: z.string().nullable(),
});
