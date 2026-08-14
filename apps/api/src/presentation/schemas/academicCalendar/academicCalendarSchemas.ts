import { z } from "zod";

export const calendarScopeSchema = z.object({
  type: z.enum(["university", "faculty"]),
  id: z.coerce.number().int().positive(),
});
export const calendarRangeSchema = z.object({
  startsAt: z.string().datetime({ offset: true }).optional(),
  endsAt: z.string().datetime({ offset: true }).optional(),
  academicYear: z
    .string()
    .regex(/^\d{4}\/\d{4}$/)
    .optional(),
});
export const calendarScopeQuerySchema = z
  .object({
    universityId: z.coerce.number().int().positive().optional(),
    facultyId: z.coerce.number().int().positive().optional(),
  })
  .merge(calendarRangeSchema)
  .refine((value) => Boolean(value.universityId) !== Boolean(value.facultyId));
export const academicPeriodKindSchema = z.enum([
  "semester",
  "teaching",
  "non_working",
  "make_up",
  "exam",
  "important",
  "term",
  "enrollment",
  "holiday",
  "custom",
]);
export const academicPeriodCreateSchema = z.object({
  scope: calendarScopeSchema,
  academicYear: z.string().regex(/^\d{4}\/\d{4}$/),
  kind: academicPeriodKindSchema,
  categoryKey: z
    .string()
    .regex(/^[a-z][a-z0-9_-]{1,59}$/)
    .optional(),
  name: z.string().trim().min(1).max(200),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }),
});
export const academicPeriodPatchSchema = academicPeriodCreateSchema
  .omit({ scope: true })
  .partial();
export const blackoutCreateSchema = z.object({
  scope: calendarScopeSchema,
  name: z.string().trim().min(1).max(200),
  reason: z.string().max(2000).nullable().optional(),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }),
});
export const blackoutPatchSchema = blackoutCreateSchema
  .omit({ scope: true })
  .partial();
export const calendarIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
export const calendarCategoryKeyParamSchema = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_-]{1,59}$/),
});
export const calendarFacultyYearQuerySchema = z.object({
  facultyId: z.coerce.number().int().positive(),
  academicYear: z.string().regex(/^\d{4}\/\d{4}$/),
  locale: z.enum(["sr", "sr-Cyrl", "en", "fr", "hu"]).optional(),
});
export const academicCalendarImportSchema = z.object({
  facultyId: z.coerce.number().int().positive(),
  academicYear: z.string().regex(/^\d{4}\/\d{4}$/),
  csv: z.string().min(1).max(5_000_000),
});
export const academicCalendarCopySchema = z.object({
  facultyId: z.coerce.number().int().positive(),
  sourceAcademicYear: z.string().regex(/^\d{4}\/\d{4}$/),
  targetAcademicYear: z.string().regex(/^\d{4}\/\d{4}$/),
});
export const academicCalendarCategoryCreateSchema = z.object({
  facultyId: z.coerce.number().int().positive(),
  key: z.string().regex(/^[a-z][a-z0-9_-]{1,59}$/),
  label: z.string().trim().min(1).max(80),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  sortOrder: z.number().int().min(0).max(999),
});
export const academicCalendarCategoryPatchSchema =
  academicCalendarCategoryCreateSchema
    .omit({ facultyId: true, key: true })
    .partial();
