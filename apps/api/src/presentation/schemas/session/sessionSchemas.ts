import { z } from "zod";

const id = z.coerce.number().int().positive();

const SESSION_TYPES = ["Predavanja", "Računarske vežbe", "Auditorne vežbe", "Laboratorijske vežbe", "Konsultacije"] as const;

export const generateSessionSchema = z.object({
  subjectId: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]),
  sessionNumber: z.union([z.number().int(), z.string().regex(/^\d+$/)]).optional(),
  sessionType: z.enum(SESSION_TYPES).optional(),
});

export const invalidateSessionSchema = z.object({
  sessionId: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]),
});

export const sessionIdParamSchema = z.object({
  id,
});

export const subjectIdQuerySchema = z.object({
  subjectId: id,
});
