import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { publishedFlashcardService } from "@tapizlabs/sdk/flashcards";
import type { PublishFromBankPayload } from "@tapizlabs/sdk/flashcards";

/**
 * Assistant-curated flashcard sets published to a subject's students.
 *
 * Kept in its own key namespace from `flashcardKeys` because these are a different resource
 * owned by a different role: invalidating a student's private sets must never invalidate the
 * published ones, or vice versa.
 */
export const publishedFlashcardKeys = {
  mine: () => ["published-flashcards", "mine"] as const,
  cards: (setId: number) => ["published-flashcards", "cards", setId] as const,
  bySubject: (subjectId: number) => ["published-flashcards", "subject", subjectId] as const,
  studentCards: (setId: number) => ["published-flashcards", "student-cards", setId] as const,
};

// ── Assistant ────────────────────────────────────────────────────────────────

/** Every set the signed-in assistant owns, drafts included. */
export function usePublishedFlashcardSets() {
  return useQuery({
    queryKey: publishedFlashcardKeys.mine(),
    queryFn: () => publishedFlashcardService.listMySets().then((r) => r.data),
  });
}

export function usePublishedFlashcards(setId: number | null) {
  return useQuery({
    queryKey: publishedFlashcardKeys.cards(setId!),
    queryFn: () => publishedFlashcardService.listCards(setId!).then((r) => r.data),
    enabled: setId !== null,
  });
}

/** Creates a draft set from selected bank questions. Publishing is a separate, explicit step. */
export function usePublishFromBank() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ bankId, payload }: { bankId: number; payload: PublishFromBankPayload }) =>
      publishedFlashcardService.publishFromBank(bankId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: publishedFlashcardKeys.mine() }),
  });
}

export function useSetFlashcardSetPublished() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ setId, published }: { setId: number; published: boolean }) =>
      publishedFlashcardService.setPublished(setId, published),
    onSuccess: () => qc.invalidateQueries({ queryKey: publishedFlashcardKeys.mine() }),
  });
}

export function useDeletePublishedFlashcardSet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (setId: number) => publishedFlashcardService.deleteSet(setId),
    onSuccess: () => qc.invalidateQueries({ queryKey: publishedFlashcardKeys.mine() }),
  });
}

// ── Student ──────────────────────────────────────────────────────────────────

/** Published sets for one enrolled subject. Drafts are filtered out server-side. */
export function usePublishedSetsForSubject(subjectId: number | null) {
  return useQuery({
    queryKey: publishedFlashcardKeys.bySubject(subjectId!),
    queryFn: () => publishedFlashcardService.listForSubject(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useStudentPublishedFlashcards(setId: number | null) {
  return useQuery({
    queryKey: publishedFlashcardKeys.studentCards(setId!),
    queryFn: () => publishedFlashcardService.listCardsAsStudent(setId!).then((r) => r.data),
    enabled: setId !== null,
  });
}
