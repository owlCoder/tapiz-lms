import { z } from "zod";

const id = z.coerce.number().int().positive();
const nonEmptyString = z.string().trim().min(1);
const questionTypeSchema = z.enum(["single", "multiple", "truefalse"]);

const optionSchema = z.object({
  text: nonEmptyString.max(500),
  is_correct: z.boolean(),
});

export const subjectIdParamSchema = z.object({ subjectId: id });
export const bankIdParamSchema = z.object({ bankId: id });
export const questionIdParamSchema = z.object({ questionId: id });
export const quizIdParamSchema = z.object({ quizId: id });
export const attemptIdParamSchema = z.object({ attemptId: id });
export const activityIdParamSchema = z.object({ activityId: id });
export const attachmentIdParamSchema = z.object({ attachmentId: id });
export const fileIdParamSchema = z.object({ fileId: id });
export const submissionIdParamSchema = z.object({ submissionId: id });
export const tagIdParamSchema = z.object({ tagId: id });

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

export const createQuestionBodySchema = z.object({
  text: nonEmptyString,
  type: questionTypeSchema.default("single"),
  points: z.number().positive(),
  explanation: z.string().optional(),
  options: z.array(optionSchema).min(2),
});

export const updateQuestionBodySchema = z.object({
  text: nonEmptyString.optional(),
  type: questionTypeSchema.optional(),
  points: z.number().positive().optional(),
  explanation: z.string().optional(),
  options: z.array(optionSchema).min(2).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const bulkQuestionsBodySchema = z.object({
  questions: z.array(createQuestionBodySchema).min(1).max(500),
});

export const createQuizBodySchema = z.object({
  title: nonEmptyString.max(300),
  questionIds: z.array(id).min(1),
  opensAt: nonEmptyString,
  closesAt: nonEmptyString,
  durationMinutes: z.number().int().positive().optional(),
  maxAttempts: z.number().int().positive().optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
  showResultsAfter: z.enum(["submission", "closing"]).optional(),
  scoreColumnId: z.number().int().positive().nullable().optional(),
  penaltyPercent: z.number().min(0).max(100).nullable().optional(),
});

export const updateQuizBodySchema = z.object({
  title: nonEmptyString.max(300).optional(),
  questionIds: z.array(id).min(1).optional(),
  opensAt: z.string().nullable().optional(),
  closesAt: z.string().nullable().optional(),
  durationMinutes: z.number().int().positive().nullable().optional(),
  maxAttempts: z.number().int().positive().optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
  showResultsAfter: z.enum(["submission", "closing"]).optional(),
  scoreColumnId: z.number().int().positive().nullable().optional(),
  penaltyPercent: z.number().min(0).max(100).nullable().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const quizSubmitBodySchema = z.object({
  answers: z.array(z.object({
    questionId: id,
    selectedOptions: z.array(id),
  })),
});

export const saveDraftBodySchema = z.object({
  answers: z.record(z.string(), z.array(id)),
});

export const createPracticalBodySchema = z.object({
  title: nonEmptyString.max(300),
  activityType: z.string().max(100).optional(),
  description: z.string().optional(),
  visibleFrom: z.string().nullable().optional(),
  uploadsOpenAt: z.string().nullable().optional(),
  uploadsCloseAt: z.string().nullable().optional(),
  allowedMimeTypes: z.array(z.string()).optional(),
  maxFileSizeMb: z.number().int().positive().optional(),
  scoreColumnId: z.number().int().positive().nullable().optional(),
});

export const updatePracticalBodySchema = z.object({
  title: nonEmptyString.max(300).optional(),
  activityType: z.string().max(100).optional(),
  description: z.string().optional(),
  visibleFrom: z.string().nullable().optional(),
  uploadsOpenAt: z.string().nullable().optional(),
  uploadsCloseAt: z.string().nullable().optional(),
  allowedMimeTypes: z.array(z.string()).optional(),
  maxFileSizeMb: z.number().int().positive().optional(),
  scoreColumnId: z.number().int().positive().nullable().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const gradeSubmissionBodySchema = z.object({
  score: z.number().min(0).optional(),
  comment: z.string().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const createTagBodySchema = z.object({
  name: nonEmptyString.max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const setQuestionTagsBodySchema = z.object({
  tagIds: z.array(id),
});

export const drawByDistributionBodySchema = z.object({
  distribution: z.array(z.object({
    tagId: id,
    count: z.number().int().min(0).max(100),
  })),
});
