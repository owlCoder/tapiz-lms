import { z } from "zod";

export const studentIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const studentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  smer: z.string().trim().optional(),
  enrollmentYear: z.coerce.number().int().optional(),
  sortField: z.string().optional(),
  sortDir: z.enum(["asc", "desc"]).default("asc"),
});

export const updateStudentBodySchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  email: z.string().email().optional(),
  indexNumber: z.number().int().positive().optional(),
  enrollmentYear: z.number().int().optional(),
  grupa: z.number().int().nullable().optional(),
  smer: z.string().optional(),
  isActive: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });
