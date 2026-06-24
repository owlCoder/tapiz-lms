import { z } from "zod";

export const authUserRoleSchema = z.enum(["student", "assistant", "faculty_manager", "super_admin"]);
export const planTypeSchema = z.enum(["starter", "pro", "institution"]);

export const storedAuthUserSchema = z.object({
  token: z.string().min(1),
  role: authUserRoleSchema,
  firstName: z.string().catch(""),
  lastName: z.string().catch(""),
  sub: z.number().optional(),
  plan: planTypeSchema.optional(),
  planExpiresAt: z.string().nullable().optional(),
  universityId: z.number().nullable().optional(),
  universityShortName: z.string().nullable().optional(),
  universityName: z.string().nullable().optional(),
  facultyId: z.number().nullable().optional(),
  facultyShortName: z.string().nullable().optional(),
  facultyName: z.string().nullable().optional(),
  departmentId: z.number().nullable().optional(),
  chairId: z.number().nullable().optional(),
  facultyLogoUrl: z.string().nullable().optional(),
});
