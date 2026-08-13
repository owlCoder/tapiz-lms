import { z } from "zod";

const id = z.coerce.number().int().positive();

export const syllabusSubjectIdParamSchema = z.object({ subjectId: id });
export const syllabusWeekIdParamSchema = z.object({ id });

export const createSyllabusWeekSchema = z.object({
  weekNumber: z.int().min(1).max(52),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  materialIds: z.array(z.int().positive()).max(50).optional(),
});

export const updateSyllabusWeekSchema = z.object({
  weekNumber: z.int().min(1).max(52).optional(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  materialIds: z.array(z.int().positive()).max(50).optional(),
});
