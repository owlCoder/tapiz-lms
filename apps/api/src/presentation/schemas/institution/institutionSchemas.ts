import { z } from "zod";

const id = z.coerce.number().int().positive();
const planSchema = z.enum(["starter", "pro", "institution"]);
const nonEmpty = z.string().trim().min(1);

export const universityIdParamSchema = z.object({ univId: id });
export const facultyIdParamSchema = z.object({ facId: id });
export const departmentIdParamSchema = z.object({ deptId: id });
export const entityIdParamSchema = z.object({ id: id });

export const createUniversityBodySchema = z.object({
  name: nonEmpty.max(200),
  shortName: nonEmpty.max(50),
  city: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  contactEmail: z.string().email().nullable().optional(),
  website: z.string().url().nullable().optional(),
  plan: planSchema.optional(),
});

const retentionMonths = z.int().min(1).max(120).nullable().optional();

export const updateUniversityBodySchema = z.object({
  name: nonEmpty.max(200).optional(),
  shortName: nonEmpty.max(50).optional(),
  city: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  contactEmail: z.string().email().nullable().optional(),
  website: z.string().url().nullable().optional(),
  plan: planSchema.optional(),
  isActive: z.boolean().nullable().optional(),
  notificationRetentionMonths: retentionMonths,
  activityLogRetentionMonths: retentionMonths,
  auditLogRetentionMonths: retentionMonths,
  officeHoursRetentionMonths: retentionMonths,
  quizAttemptPayloadRetentionMonths: retentionMonths,
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const setUniversityLicenseBodySchema = z.object({
  plan: planSchema,
  licenseActive: z.boolean(),
  licenseExpiresAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: "licenseExpiresAt mora biti validan datum" }).nullable().optional(),
});

export const createFacultyBodySchema = z.object({
  universityId: id,
  name: nonEmpty.max(200),
  shortName: nonEmpty.max(50),
  city: z.string().nullable().optional(),
  contactEmail: z.string().email().nullable().optional(),
  website: z.string().url().nullable().optional(),
  plan: planSchema.optional(),
});

export const updateFacultyBodySchema = z.object({
  universityId: id.optional(),
  name: nonEmpty.max(200).optional(),
  shortName: nonEmpty.max(50).optional(),
  city: z.string().nullable().optional(),
  contactEmail: z.string().email().nullable().optional(),
  website: z.string().url().nullable().optional(),
  plan: planSchema.optional(),
  isActive: z.boolean().nullable().optional(),
  logoUrl: z.string().nullable().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const setFacultyLicenseBodySchema = z.object({
  plan: planSchema,
  licenseActive: z.boolean(),
  licenseExpiresAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: "licenseExpiresAt mora biti validan datum" }).nullable().optional(),
});

export const createDepartmentBodySchema = z.object({
  facultyId: id,
  name: nonEmpty.max(200),
  shortName: z.string().nullable().optional(),
});

export const updateDepartmentBodySchema = z.object({
  facultyId: id.optional(),
  name: nonEmpty.max(200).optional(),
  shortName: z.string().nullable().optional(),
  isActive: z.boolean().nullable().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const createChairBodySchema = z.object({
  departmentId: id,
  name: nonEmpty.max(200),
  shortName: z.string().nullable().optional(),
});

export const updateChairBodySchema = z.object({
  departmentId: id.optional(),
  name: nonEmpty.max(200).optional(),
  shortName: z.string().nullable().optional(),
  isActive: z.boolean().nullable().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });
