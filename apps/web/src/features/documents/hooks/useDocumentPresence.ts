import { useCallback } from "react";
import type * as Ably from "ably";
import { documentService } from "@tapizlabs/sdk/documents";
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
 * Live list of assistants currently viewing or editing a document.
 *
 * The mechanics live in `useRealtimePresence`, shared with Decks; this only binds the document's
 * channel name and token endpoint. The channel name must match what the token authorises — the
 * server scopes the Ably capability to `doc:<id>` and nothing else.
 */
export function useDocumentPresence(
  documentId: number | null,
  { name, assistantId, editing }: Options,
): PresenceMember[] {
  const fetchToken = useCallback(
    () => documentService.realtimeToken(documentId as number)
      .then((response) => response.data as Ably.TokenRequest),
    [documentId],
  );

  return useRealtimePresence({
    channelName: documentId == null ? null : `doc:${documentId}`,
    fetchToken,
    name,
    assistantId,
    editing,
  });
}
