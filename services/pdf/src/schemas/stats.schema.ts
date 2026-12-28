import { z } from "zod";

const PerStudentSchema = z.object({
  count:          z.string().max(20),
  lastName:       z.string().max(100).optional(),
  firstName:      z.string().max(100).optional(),
  smer:           z.string().max(200).optional(),
  indexNumber:    z.string().max(50).optional(),
  enrollmentYear: z.string().max(20).optional(),
});

const PerSessionSchema = z.object({
  sessionNumber: z.string().max(20),
  count:         z.string().max(20),
});

export const StatsBodySchema = z.object({
  stats: z.object({
    perStudent:    z.array(PerStudentSchema).max(2000),
    perSession:    z.array(PerSessionSchema).max(500),
    totalSessions: z.number(),
    totalStudents: z.number().optional(),
  }),
  matrix: z.object({ enrolledCount: z.number().optional() }).optional(),
  subject: z.object({
    name:             z.string().max(200),
    code:             z.string().max(50),
    absenceThreshold: z.number().optional(),
  }),
});

export type StatsBody = z.infer<typeof StatsBodySchema>;
