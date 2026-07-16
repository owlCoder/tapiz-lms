import { z } from "zod";

/** Mirrors `Domain/dto/syllabus/SyllabusDto.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const syllabusWeekSchema = z.object({
  id: z.int(),
  subjectId: z.int(),
  weekNumber: z.int(),
  title: z.string(),
  description: z.string(),
  materialIds: z.array(z.int()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const syllabusWeekListSchema = z.array(syllabusWeekSchema);

export const syllabusDeleteResultSchema = z.object({
  ok: z.literal(true),
});
