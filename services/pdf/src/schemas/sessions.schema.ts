import { z } from "zod";

export const SessionsBodySchema = z.object({
  subjectName: z.string().max(200),
  exportedAt:  z.string().max(50).optional(),
  sessions: z.array(z.object({
    id:            z.number(),
    sessionNumber: z.number(),
    sessionType:   z.string().max(50),
    date:          z.string().max(50),
  })).max(500),
});

export type SessionsBody = z.infer<typeof SessionsBodySchema>;
