import { z } from "zod";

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
});

export const examRegistrationListSchema = z.array(examRegistrationSchema);

export const examOkResultSchema = z.object({
  ok: z.literal(true),
});
