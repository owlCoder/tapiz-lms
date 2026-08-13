import { z } from "zod";

export const integrationGradesQuerySchema = z.object({
  subjectId: z.coerce.number().int().positive(),
  studentId: z.coerce.number().int().positive().optional(),
});

export const integrationGradesExportQuerySchema = integrationGradesQuerySchema;

export const integrationStudentsQuerySchema = z.object({
  subjectId: z.coerce.number().int().positive(),
});
