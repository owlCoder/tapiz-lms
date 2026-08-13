import { z } from "zod";

const id = z.coerce.number().int().positive();
const token = z.string().trim().min(1);
const answerValueSchema = z.union([z.string(), z.array(z.string())]);
const isoDateTime = z.string().datetime({ offset: true });

/**
 * Same operator vocabulary as `Domain/dto/forms/FormQuestionDto.ts`'s `QuestionConditionOperator`.
 * `value` is always an array (even for a single-value equals/notEquals check) — see that file's
 * doc comment for why this avoids a Kotlin-codegen-breaking union.
 */
const conditionSchema = z.object({
  questionId: z.number().int().positive(),
  operator: z.enum(["equals", "notEquals", "in"]),
  value: z.array(z.string()),
});

const questionSchema = z.object({
  id: z.number().int().optional(),
  label: z.string().min(1),
  type: z.string().min(1),
  required: z.boolean(),
  // Options are a plain list of choice labels (only select/radio/checkbox use them).
  // Historically typed as a record|array union to match the jsonb default `{}`, but
  // every stored value is a string array and the web client already types it `string[]`.
  options: z.array(z.string()).optional(),
  position: z.number().int().optional(),
  condition: conditionSchema.nullable().optional(),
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
