import { z } from "zod";

const QuestionOptionSchema = z.object({
  text:       z.string().max(500),
  is_correct: z.boolean(),
});

const QuestionSchema = z.object({
  id:          z.number(),
  text:        z.string().max(2000),
  type:        z.enum(["single", "multiple", "truefalse"]),
  points:      z.number(),
  explanation: z.string().max(2000).nullable().optional(),
  options:     z.array(QuestionOptionSchema).max(10),
  tags: z.array(z.object({
    name:  z.string().max(100),
    color: z.string().max(50),
  })).max(20).optional(),
});

export const QuestionBankBodySchema = z.object({
  title:          z.string().max(200),
  exportedAt:     z.string().max(50).optional(),
  includeAnswers: z.boolean().optional(),
  questions:      z.array(QuestionSchema).max(500),
});

export type QuestionBankBody  = z.infer<typeof QuestionBankBodySchema>;
export type Question          = z.infer<typeof QuestionSchema>;
export type QuestionOption    = z.infer<typeof QuestionOptionSchema>;
