import { z } from "zod";

export const flashcardSetSchema = z.object({
  id: z.int(),
  name: z.string(),
  subjectId: z.int(),
  subjectName: z.string(),
  subjectAcademicYear: z.string(),
  studentId: z.int(),
  cardCount: z.int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const flashcardSetListSchema = z.array(flashcardSetSchema);

export const flashcardSchema = z.object({
  id: z.int(),
  setId: z.int(),
  question: z.string(),
  answer: z.string(),
  position: z.int(),
  createdAt: z.string(),
});

export const flashcardListSchema = z.array(flashcardSchema);

export const flashcardOkResultSchema = z.object({
  ok: z.literal(true),
});

export const flashcardShareLinkSchema = z.object({
  token: z.string(),
  expiresAt: z.string().nullable(),
});

export const publicFlashcardCardSchema = z.object({
  id: z.int(),
  question: z.string(),
  answer: z.string(),
});

export const publicFlashcardSetSchema = z.object({
  name: z.string(),
  subjectName: z.string(),
  cards: z.array(publicFlashcardCardSchema),
});
