import { z } from "zod";

const id = z.coerce.number().int().positive();
const nonEmptyString = z.string().trim().min(1);
export const questionTypeSchema = z.enum(["single", "multiple", "truefalse"]);

const optionSchema = z.object({
  text: nonEmptyString.max(500),
  is_correct: z.boolean(),
});

export const subjectIdParamSchema = z.object({ subjectId: id });
export const bankIdParamSchema    = z.object({ bankId: id });
export const questionIdParamSchema = z.object({ questionId: id });
export const tagIdParamSchema     = z.object({ tagId: id });
/** Combined params for `/:bankId/questions/:questionId` routes (contract `request.params` must validate both segments at once). */
export const bankQuestionIdParamSchema = z.object({ bankId: id, questionId: id });
/** Combined params for `/:bankId/subjects/:subjectId` link/unlink routes. */
export const bankSubjectParamSchema = z.object({ bankId: id, subjectId: id });

export const bankNameBodySchema = z.object({
  name: nonEmptyString.max(200),
});

export const drawRandomQuerySchema = z.object({
  count: z.coerce.number().int().min(1).max(100).default(10),
});

export const pageQuerySchema = z.object({
  page:  z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const questionsPageQuerySchema = pageQuerySchema.extend({
  search: z.string().trim().max(200).optional(),
});

export const createQuestionBodySchema = z.object({
  text:        nonEmptyString,
  type:        questionTypeSchema.default("single"),
  points:      z.number().positive(),
  explanation: z.string().optional(),
  options:     z.array(optionSchema).min(2),
});

export const updateQuestionBodySchema = z.object({
  text:        nonEmptyString.optional(),
  type:        questionTypeSchema.optional(),
  points:      z.number().positive().optional(),
  explanation: z.string().optional(),
  options:     z.array(optionSchema).min(2).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const bulkQuestionsBodySchema = z.object({
  questions: z.array(createQuestionBodySchema).min(1).max(500),
});

export const createTagBodySchema = z.object({
  name:  nonEmptyString.max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const updateTagBodySchema = z.object({
  name: nonEmptyString.max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

/** Tags on a single question stay in the tens at most; this is a generous ceiling, not a real limit. */
const MAX_TAGS_PER_QUESTION = 50;

export const setQuestionTagsBodySchema = z.object({
  tagIds: z.array(id).max(MAX_TAGS_PER_QUESTION),
});

export const bulkSetQuestionTagsBodySchema = z.object({
  assignments: z.array(z.object({
    questionId: id,
    tagIds: z.array(id).max(MAX_TAGS_PER_QUESTION),
  })).min(1).max(500),
});

const importTagSchema = z.object({
  name:  nonEmptyString.max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
});

export const importBankBodySchema = z.object({
  name: nonEmptyString.max(200),
  questions: z.array(z.object({
    text:        nonEmptyString,
    type:        questionTypeSchema.default("single"),
    points:      z.number().positive(),
    explanation: z.string().optional(),
    options:     z.array(z.object({ text: nonEmptyString.max(500), is_correct: z.boolean() })).min(2),
    tags:        z.array(importTagSchema).optional(),
  })).min(1).max(500),
});

export const drawByDistributionBodySchema = z.object({
  distribution: z.array(z.object({
    tagId: id,
    count: z.number().int().min(0).max(100),
  })),
});
