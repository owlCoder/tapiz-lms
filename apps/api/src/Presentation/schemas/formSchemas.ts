import { z } from "zod";

const id = z.coerce.number().int().positive();
const token = z.string().trim().min(1);
const answerValueSchema = z.union([z.string(), z.array(z.string())]);
const isoDateTime = z.string().datetime({ offset: true });

const questionSchema = z.object({
  id: z.number().int().optional(),
  label: z.string().min(1),
  type: z.string().min(1),
  required: z.boolean(),
  options: z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())]).optional(),
  position: z.number().int().optional(),
});

export const createFormSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  subjectId: z.number().int().positive().nullable().optional(),
  questions: z.array(questionSchema).optional(),
  openAt: isoDateTime.nullable().optional(),
  closeAt: isoDateTime.nullable().optional(),
});

export const updateFormSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  questions: z.array(questionSchema).optional(),
  isActive: z.boolean().optional(),
  isResultsPublic: z.boolean().optional(),
  openAt: isoDateTime.nullable().optional(),
  closeAt: isoDateTime.nullable().optional(),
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

export const shareFormSchema = z.object({
  assistantId: z.number().int().positive(),
  permission: z.enum(["view", "edit"]),
});

export const shareAssistantParamSchema = z.object({
  assistantId: id,
});

export const formShareAssistantParamSchema = z.object({
  id,
  assistantId: id,
});

export const tokenParamSchema = z.object({
  token,
});

export const formSubjectParamSchema = z.object({
  subjectId: id,
});
