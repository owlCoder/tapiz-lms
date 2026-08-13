import { useQuery, useQueryClient } from "@tanstack/react-query";
import { deckService, deckFolderService } from "@tapizlabs/sdk/decks";
import type {
  DeckTreeDto, CreateDeckDto, MoveDeckDto, DuplicateDeckDto, DeckSharePermission,
  CreateDeckFolderDto, UpdateDeckFolderDto, MoveDeckFolderDto,
} from "../models";

export const deckTreeKey = (subjectId: number) => ["decks", "tree", subjectId] as const;

export function useDeckTree(subjectId: number | null) {
  const querySubjectId = subjectId ?? 0;
  return useQuery({
    queryKey: deckTreeKey(querySubjectId),
    queryFn: () => deckService.tree(querySubjectId).then((r) => r.data as DeckTreeDto),
    enabled: subjectId != null,
    staleTime: 15 * 1000,
  });
}

/** Tree mutations (create/move/share/delete for decks and folders) with tree invalidation. */
export function useDeckTreeMutations(subjectId: number | null) {
  const qc = useQueryClient();
  const invalidate = () =>
    subjectId != null && qc.invalidateQueries({ queryKey: deckTreeKey(subjectId) });

  return {
    createDeck: async (dto: CreateDeckDto) => {
      const res = await deckService.create(dto);
      await invalidate();
      return res.data;
    },
    duplicateDeck: async (id: number, dto?: DuplicateDeckDto) => {
      const res = await deckService.duplicate(id, dto);
      await invalidate();
      return res.data;
    },
    moveDeck: async (id: number, dto: MoveDeckDto) => {
      await deckService.move(id, dto);
      await invalidate();
    },
    deleteDeck: async (id: number) => {
      await deckService.delete(id);
      await invalidate();
    },
    shareDeck: async (id: number, assistantId: number, permission: DeckSharePermission) => {
      await deckService.share(id, assistantId, permission);
      await invalidate();
    },
    unshareDeck: async (id: number, assistantId: number) => {
      await deckService.unshare(id, assistantId);
      await invalidate();
    },
    createFolder: async (dto: CreateDeckFolderDto) => {
      const res = await deckFolderService.create(dto);
      await invalidate();
      return res.data;
    },
    updateFolder: async (id: number, dto: UpdateDeckFolderDto) => {
      await deckFolderService.update(id, dto);
      await invalidate();
    },
    moveFolder: async (id: number, dto: MoveDeckFolderDto) => {
      await deckFolderService.move(id, dto);
      await invalidate();
    },
    deleteFolder: async (id: number) => {
      await deckFolderService.delete(id);
      await invalidate();
    },
    shareFolder: async (id: number, assistantId: number, permission: DeckSharePermission) => {
      await deckFolderService.share(id, assistantId, permission);
      await invalidate();
    },
    unshareFolder: async (id: number, assistantId: number) => {
      await deckFolderService.unshare(id, assistantId);
      await invalidate();
    },
  };
}
