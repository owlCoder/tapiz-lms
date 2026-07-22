import { z } from "zod";

const id = z.coerce.number().int().positive();
const nonEmptyString = z.string().trim().min(1);

export const flashcardSetIdParamSchema = z.object({ id });
export const flashcardIdParamSchema = z.object({ id, cardId: id });
export const flashcardPublicTokenParamSchema = z.object({ token: z.string().trim().min(1) });

export const createFlashcardSetBodySchema = z.object({
  name: nonEmptyString.max(200),
  subjectId: id,
});

export const updateFlashcardSetBodySchema = z.object({
  name: nonEmptyString.max(200).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const createFlashcardBodySchema = z.object({
  question: nonEmptyString.max(2000),
  answer: nonEmptyString.max(2000),
});

export const updateFlashcardBodySchema = z.object({
  question: nonEmptyString.max(2000).optional(),
  answer: nonEmptyString.max(2000).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Body ne sme biti prazan" });

export const createFlashcardShareLinkBodySchema = z.object({
  expiresAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: "expiresAt mora biti validan datum" }).nullable().optional(),
});
