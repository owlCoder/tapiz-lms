import { useQuery } from "@tanstack/react-query";
import { deckService } from "@tapizlabs/sdk/decks";
import type { DeckDto } from "../models";

export const deckKey = (id: number) => ["decks", "detail", id] as const;

export function useDeck(id: number | null) {
  return useQuery({
    queryKey: deckKey(id ?? 0),
    queryFn: () => deckService.get(id!).then((r) => r.data as DeckDto),
    enabled: id != null,
    staleTime: 0,
  });
}
