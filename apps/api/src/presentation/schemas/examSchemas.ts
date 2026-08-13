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
