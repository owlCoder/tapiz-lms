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

// ── Published (assistant-curated) sets — proposal #54 ────────────────────────

/** The owning assistant's view: includes drafts, so `publishedAt` is nullable. */
export const publishedFlashcardSetSchema = z.object({
  id: z.int(),
  name: z.string(),
  subjectId: z.int(),
  subjectName: z.string(),
  subjectAcademicYear: z.string(),
  assistantId: z.int(),
  cardCount: z.int(),
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const publishedFlashcardSetListSchema = z.array(publishedFlashcardSetSchema);

/**
 * The student's view. `assistantId` is deliberately absent and `publishedAt` is required:
 * a student can only ever be shown a set that is actually published.
 */
export const studentPublishedFlashcardSetSchema = z.object({
  id: z.int(),
  name: z.string(),
  subjectId: z.int(),
  subjectName: z.string(),
  subjectAcademicYear: z.string(),
  cardCount: z.int(),
  publishedAt: z.string(),
});

export const studentPublishedFlashcardSetListSchema = z.array(studentPublishedFlashcardSetSchema);

export const publishedFlashcardSchema = z.object({
  id: z.int(),
  setId: z.int(),
  question: z.string(),
  answer: z.string(),
  position: z.int(),
});

export const publishedFlashcardListSchema = z.array(publishedFlashcardSchema);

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
