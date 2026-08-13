import { z } from "zod";
import { compareOpSchema } from "../../schemas/exam/examSchemas";

/** Mirrors `Domain/dto/exam/ExamDto.ts` (wire shape: `Date` fields serialize to ISO strings). */
export const examTermSchema = z.object({
  id: z.int(),
  subjectId: z.int(),
  name: z.string(),
  examAt: z.string(),
  location: z.string(),
  registrationDeadline: z.string().nullable(),
  maxSeats: z.int().nullable(),
  notes: z.string(),
  createdBy: z.int(),
  createdAt: z.string(),
  registeredCount: z.int(),
});

export const examTermListSchema = z.array(examTermSchema);

export const studentExamTermSchema = examTermSchema.extend({
  subjectName: z.string(),
  isRegistered: z.boolean(),
  assignedSlotAt: z.string().nullable(),
});

export const studentExamTermListSchema = z.array(studentExamTermSchema);

export const examRegistrationSchema = z.object({
  id: z.int(),
  studentId: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  indexNumber: z.int(),
  enrollmentYear: z.int(),
  smer: z.string(),
  registeredAt: z.string(),
  assignedSlotAt: z.string().nullable(),
});

export const examRegistrationListSchema = z.array(examRegistrationSchema);

export const examOkResultSchema = z.object({
  ok: z.literal(true),
});

export const eligibilityConditionResponseSchema = z.object({
  id: z.int(),
  sheetId: z.int(),
  columnId: z.int(),
  columnName: z.string(),
  operator: compareOpSchema,
  thresholdValue: z.number(),
});

export const eligibilityConditionListSchema = z.array(eligibilityConditionResponseSchema);

export const examSeatAssignmentSchema = z.object({
  studentId: z.int(),
  firstName: z.string(),
  lastName: z.string(),
  indexNumber: z.int(),
  seatNumber: z.int(),
});

export const examSeatingChartSchema = z.array(examSeatAssignmentSchema);
