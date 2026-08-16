import { z } from "zod";
import {
  ACADEMIC_CALENDAR_LOCALES,
  DEFAULT_ACADEMIC_CALENDAR_LOCALE,
} from "../generators/academicCalendarLabels";

const PeriodSchema = z
  .object({
    id: z.number().int(),
    academicYear: z.string().max(9),
    kind: z.enum([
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
    ]),
    categoryKey: z.string().max(60),
    name: z.string().max(200),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
  })
  .passthrough();

const BlackoutSchema = z
  .object({
    id: z.number().int(),
    name: z.string().max(200),
    reason: z.string().max(2000).nullable(),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
  })
  .passthrough();

const CategorySchema = z
  .object({
    key: z.string().max(60),
    label: z.string().max(80),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    sortOrder: z.number().int(),
  })
  .passthrough();

export const AcademicCalendarBodySchema = z.object({
  academicYear: z.string().regex(/^\d{4}\/\d{4}$/),
  facultyName: z.string().trim().min(1).max(200),
  universityName: z.string().trim().min(1).max(200).nullable().optional(),
  facultyLogo: z
    .string()
    .regex(/^data:image\/(?:png|jpeg);base64,/)
    .max(2_000_000)
    .nullable()
    .optional(),
  locale: z
    .enum(ACADEMIC_CALENDAR_LOCALES)
    .default(DEFAULT_ACADEMIC_CALENDAR_LOCALE),
  calendar: z
    .object({
      periods: z.array(PeriodSchema).max(500),
      blackouts: z.array(BlackoutSchema).max(200),
      categories: z.array(CategorySchema).max(100),
    })
    .passthrough(),
});

export type AcademicCalendarBody = z.infer<typeof AcademicCalendarBodySchema>;
