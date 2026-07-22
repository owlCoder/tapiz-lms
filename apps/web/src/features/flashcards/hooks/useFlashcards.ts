import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { flashcardService } from "@tapizlabs/sdk/flashcards";
import type {
  CreateFlashcardPayload,
  CreateFlashcardSetPayload,
  UpdateFlashcardPayload,
  UpdateFlashcardSetPayload,
} from "@tapizlabs/sdk/flashcards";

export const flashcardKeys = {
  sets: () => ["flashcards", "sets"] as const,
  cards: (setId: number) => ["flashcards", "cards", setId] as const,
  shareLink: (setId: number) => ["flashcards", "share-link", setId] as const,
  publicSet: (token: string) => ["flashcards", "public-set", token] as const,
};

export function useFlashcardSets() {
  return useQuery({
    queryKey: flashcardKeys.sets(),
    queryFn: () => flashcardService.listSets().then((r) => r.data),
  });
}

export function useFlashcards(setId: number | null) {
  return useQuery({
    queryKey: flashcardKeys.cards(setId!),
    queryFn: () => flashcardService.listCards(setId!).then((r) => r.data),
    enabled: setId !== null,
  });
}

export function useCreateFlashcardSet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateFlashcardSetPayload) => flashcardService.createSet(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: flashcardKeys.sets() }),
  });
}

export function useUpdateFlashcardSet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ setId, payload }: { setId: number; payload: UpdateFlashcardSetPayload }) =>
      flashcardService.updateSet(setId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: flashcardKeys.sets() }),
  });
}

export function useDeleteFlashcardSet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (setId: number) => flashcardService.deleteSet(setId),
    onSuccess: () => qc.invalidateQueries({ queryKey: flashcardKeys.sets() }),
  });
}

export function useAddFlashcard(setId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateFlashcardPayload) => flashcardService.addCard(setId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: flashcardKeys.cards(setId) });
      qc.invalidateQueries({ queryKey: flashcardKeys.sets() });
    },
  });
}

export function useUpdateFlashcard(setId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cardId, payload }: { cardId: number; payload: UpdateFlashcardPayload }) =>
      flashcardService.updateCard(setId, cardId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: flashcardKeys.cards(setId) }),
  });
}

export function useDeleteFlashcard(setId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (cardId: number) => flashcardService.deleteCard(setId, cardId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: flashcardKeys.cards(setId) });
      qc.invalidateQueries({ queryKey: flashcardKeys.sets() });
    },
  });
}

export function useFlashcardShareLink(setId: number | null) {
  return useQuery({
    queryKey: flashcardKeys.shareLink(setId!),
    queryFn: () => flashcardService.getShareLink(setId!).then((r) => r.data),
    enabled: setId !== null,
  });
}

export function useCreateFlashcardShareLink(setId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (expiresAt?: string | null) => flashcardService.createShareLink(setId, expiresAt),
    onSuccess: (res) => qc.setQueryData(flashcardKeys.shareLink(setId), res.data),
  });
}

export function useRevokeFlashcardShareLink(setId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => flashcardService.revokeShareLink(setId),
    onSuccess: () => qc.setQueryData(flashcardKeys.shareLink(setId), null),
  });
}

export function usePublicFlashcardSet(token: string | null) {
  return useQuery({
    queryKey: flashcardKeys.publicSet(token!),
    queryFn: () => flashcardService.getPublicSet(token!).then((r) => r.data),
    enabled: token !== null,
    retry: false,
  });
}
