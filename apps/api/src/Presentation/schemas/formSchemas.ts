import { z } from "zod";

const id = z.coerce.number().int().positive();
const token = z.string().trim().min(1);
const answerValueSchema = z.union([z.string(), z.array(z.string())]);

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
  isResultsPublic: z.boolean().optional(),
  openAt: z.string().datetime().nullable().optional(),
  closeAt: z.string().datetime().nullable().optional(),
});

export const submitResponseSchema = z.object({
  answers: z.record(z.string(), answerValueSchema),
});

export const updateResponseSchema = z.object({
  answers: z.record(z.string(), answerValueSchema),
});

export const formIdParamSchema = z.object({
  id,
});

export const responseIdParamSchema = z.object({
  responseId: id,
});

export const tokenParamSchema = z.object({
  token,
});
