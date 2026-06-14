import { z } from "zod";

export const AttendancesBodySchema = z.object({
  subject: z.object({
    name: z.string().max(200),
    code: z.string().max(50),
  }),
  attendances: z.array(z.object({
    recordedAt: z.string().max(50).optional(),
    student: z.object({
      id:             z.number().optional(),
      lastName:       z.string().max(100).optional(),
      firstName:      z.string().max(100).optional(),
      smer:           z.string().max(200).optional(),
      // The API sends these as numbers; accept either and render as-is.
      indexNumber:    z.union([z.string().max(50), z.number()]).optional(),
      enrollmentYear: z.union([z.string().max(20), z.number()]).optional(),
    }).optional(),
    session: z.object({
      sessionNumber: z.number().optional(),
      sessionType:   z.string().max(50).optional(),
    }).optional(),
  })).max(5000),
});

export type AttendancesBody = z.infer<typeof AttendancesBodySchema>;
