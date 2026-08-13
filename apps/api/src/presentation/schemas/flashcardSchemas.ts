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

// ── Published (assistant-curated) sets — proposal #54 ────────────────────────

export const publishedSetIdParamSchema = z.object({ id });
export const publishedSubjectIdParamSchema = z.object({ subjectId: id });
export const publishedBankIdParamSchema = z.object({ bankId: id });

/**
 * Note there is no owner id anywhere in this body. The publishing assistant is taken from the
 * JWT `sub`, so there is no field a caller could forge to publish as somebody else.
 *
 * The 200-id cap mirrors `MAX_PUBLISHED_QUESTIONS` in `PublishedFlashcardService`, which is
 * where it is authoritative; this is the cheap rejection so an oversized payload never reaches
 * a database round-trip.
 */
export const publishFromBankBodySchema = z.object({
  name: nonEmptyString.max(200),
  subjectId: id,
  questionIds: z.array(id).min(1).max(200),
});

export const setPublishedBodySchema = z.object({
  published: z.boolean(),
});

export const createFlashcardShareLinkBodySchema = z.object({
  expiresAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: "expiresAt mora biti validan datum" }).nullable().optional(),
});
