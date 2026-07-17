import { z } from "zod";

export const integrationGradesQuerySchema = z.object({
  subjectId: z.coerce.number().int().positive(),
  studentId: z.coerce.number().int().positive(),
});

export const integrationStudentsQuerySchema = z.object({
  subjectId: z.coerce.number().int().positive(),
});
