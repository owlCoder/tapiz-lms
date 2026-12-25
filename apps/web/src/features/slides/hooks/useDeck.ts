import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { deckService } from "@tapizlabs/sdk/decks";
import type { DeckDto } from "../models";
import { deckTreeKey } from "./useDeckTree";

export const deckKey = (id: number) => ["decks", "detail", id] as const;

export function useDeck(id: number | null) {
  const queryId = id ?? 0;
  return useQuery({
    queryKey: deckKey(queryId),
    queryFn: () => deckService.get(queryId).then((r) => r.data as DeckDto),
    enabled: id != null,
    staleTime: 0,
  });
}

interface UseDeckLockResult {
  setLocked: (locked: boolean) => Promise<void>;
  isPending: boolean;
}

/**
 * Owner-only lock toggle. Invalidates the deck detail AND the subject tree, because the lock badge
 * is rendered from the tree's lightweight nodes while the editor reads the detail query.
 */
export function useDeckLock(deckId: number | null, subjectId: number | null): UseDeckLockResult {
  const qc = useQueryClient();
  const [isPending, setIsPending] = useState(false);

  const setLocked = useCallback(async (locked: boolean) => {
    if (deckId == null) return;
    setIsPending(true);
    try {
      await deckService.setLock(deckId, locked);
      await Promise.all([
        qc.invalidateQueries({ queryKey: deckKey(deckId) }),
        subjectId != null
          ? qc.invalidateQueries({ queryKey: deckTreeKey(subjectId) })
          : Promise.resolve(),
      ]);
    } finally {
      setIsPending(false);
    }
  }, [deckId, subjectId, qc]);

  return { setLocked, isPending };
}
