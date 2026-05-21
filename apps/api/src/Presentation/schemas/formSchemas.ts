import { z } from "zod";

export const createFormSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  questions: z.array(z.any()).optional(),
  openAt: z.string().datetime().nullable().optional(),
  closeAt: z.string().datetime().nullable().optional(),
});

export const updateFormSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  questions: z.array(z.any()).optional(),
  isActive: z.boolean().optional(),
  openAt: z.string().datetime().nullable().optional(),
  closeAt: z.string().datetime().nullable().optional(),
});

export const submitResponseSchema = z.object({
  answers: z.record(z.string(), z.unknown()),
});

export const updateResponseSchema = z.object({
  answers: z.record(z.string(), z.unknown()),
});
