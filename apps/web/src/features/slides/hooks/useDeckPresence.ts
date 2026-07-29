import { useCallback } from "react";
import type * as Ably from "ably";
import { deckService } from "@tapizlabs/sdk/decks";
import { useRealtimePresence, type PresenceMember } from "../../../shared/hooks/useRealtimePresence";

export type { PresenceMember } from "../../../shared/hooks/useRealtimePresence";

interface Options {
  /** Display name published to others; presence carries no user data on its own. */
  name: string;
  assistantId: number | null;
  /** Whether the local user currently holds the edit lease. Republished when it changes. */
  editing: boolean;
}

/**
 * Live list of assistants currently viewing or editing a deck.
 *
 * The mechanics live in `useRealtimePresence`, shared with Docs; this only binds the deck's channel
 * name and token endpoint. The channel name must match what the token authorises — the server
 * scopes the Ably capability to `deck:<id>` and nothing else.
 */
export function useDeckPresence(
  deckId: number | null,
  { name, assistantId, editing }: Options,
): PresenceMember[] {
  const fetchToken = useCallback(
    () => deckService.realtimeToken(deckId as number)
      .then((response) => response.data as Ably.TokenRequest),
    [deckId],
  );

  return useRealtimePresence({
    channelName: deckId == null ? null : `deck:${deckId}`,
    fetchToken,
    name,
    assistantId,
    editing,
  });
}
