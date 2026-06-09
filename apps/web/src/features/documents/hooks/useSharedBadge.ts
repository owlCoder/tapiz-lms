import { useQuery, useQueryClient } from "@tanstack/react-query";
import { documentService } from "@tapizlabs/sdk/resources/documents/documentService";
import type { SharedUnseenCountDto } from "../models/DocumentLeaseDto";

const SHARED_UNSEEN_KEY = ["documents", "shared", "unseen-count"] as const;

/** In-app badge: count of shares newer than the assistant's server-side "seen" timestamp. */
export function useSharedUnseenCount() {
  return useQuery({
    queryKey: SHARED_UNSEEN_KEY,
    queryFn: () => documentService.unseenCount().then((r) => (r.data as SharedUnseenCountDto).count),
    staleTime: 60 * 1000,
  });
}

export function useMarkSharedSeen() {
  const qc = useQueryClient();
  return async () => {
    await documentService.markSeen();
    qc.setQueryData(SHARED_UNSEEN_KEY, 0);
  };
}
