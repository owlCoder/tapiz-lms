import { z } from "zod";

const id = z.coerce.number().int().positive();

export const examSubjectIdParamSchema = z.object({ subjectId: id });
export const examTermIdParamSchema = z.object({ id });
export const examRegistrationIdParamSchema = z.object({ id, registrationId: id });

const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: "Invalid ISO date" });

export const createExamTermSchema = z.object({
  name: z.string().min(1).max(200),
  examAt: isoDate,
  location: z.string().max(200).optional(),
  registrationDeadline: isoDate.nullable().optional(),
  maxSeats: z.int().min(1).max(10000).nullable().optional(),
  notes: z.string().max(5000).optional(),
});

export const updateExamTermSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  examAt: isoDate.optional(),
  location: z.string().max(200).optional(),
  registrationDeadline: isoDate.nullable().optional(),
  maxSeats: z.int().min(1).max(10000).nullable().optional(),
  notes: z.string().max(5000).optional(),
});

export const assignSlotSchema = z.object({
  assignedSlotAt: isoDate.nullable(),
});

export const examRegisterSchema = z.object({
  confirmConflict: z.boolean().optional(),
});

/** Same operator vocabulary as `Domain/utils/evalFormula.ts`'s `CompareOp` — don't invent new names. */
export const compareOpSchema = z.enum(["!=", "==", "<=", ">=", "<", ">"]);

export const eligibilityConditionSchema = z.object({
  sheetId: id,
  columnId: id,
  operator: compareOpSchema,
  thresholdValue: z.number(),
});

export const setEligibilityConditionsSchema = z.object({
  conditions: z.array(eligibilityConditionSchema).max(20),
});

export const examPaperDifficultySchema = z.enum(["unspecified", "easy", "medium", "hard"]);

const examPaperQuestionSelectionSchema = z.object({
  questionId: id,
  outcome: z.string().trim().max(200).nullable().optional(),
  topic: z.string().trim().max(200).nullable().optional(),
  difficulty: examPaperDifficultySchema.optional(),
});

export const examPaperSubjectIdParamSchema = z.object({ subjectId: id });
export const examPaperIdParamSchema = z.object({ id });

export const createExamPaperPackageSchema = z.object({
  title: z.string().trim().min(1).max(200),
  examTermId: id.nullable().optional(),
  bankId: id,
  variantCount: z.int().min(1).max(20),
  seed: z.string().trim().min(1).max(128).optional(),
  questions: z.array(examPaperQuestionSelectionSchema).min(1).max(500).superRefine((questions, context) => {
    const seen = new Set<number>();
    for (const question of questions) {
      if (seen.has(question.questionId)) {
        context.addIssue({ code: "custom", message: "Question ids must be unique" });
        return;
      }
      seen.add(question.questionId);
    }
  }),
});
