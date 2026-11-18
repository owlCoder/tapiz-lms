import { useCallback, useEffect, useRef } from "react";
import type { useSyncMailFolder } from "./useMailbox";

const SYNC_INTERVAL_MS = 60_000;
type SyncFolder = ReturnType<typeof useSyncMailFolder>["mutateAsync"];

/** Only the visible, online mail workspace starts periodic IMAP syncs. */
export function useMailAutoSync(
  accountId: number | null,
  folderId: number | null,
  syncFolder: SyncFolder,
  isPending: boolean,
) {
  const lastAttempt = useRef<{ key: string; at: number } | null>(null);
  const inFlight = useRef(false);
  const key = `${accountId}:${folderId}`;

  const syncNow = useCallback(() => {
    if (accountId === null || folderId === null || isPending || inFlight.current) return;
    lastAttempt.current = { key, at: Date.now() };
    inFlight.current = true;
    void syncFolder({ accountId, folderId })
      .catch(() => { /* Keep mutation error state; retry on the next visible interval. */ })
      .finally(() => { inFlight.current = false; });
  }, [accountId, folderId, key, isPending, syncFolder]);

  useEffect(() => {
    if (accountId === null || folderId === null) return;
    const syncIfDue = () => {
      if (document.visibilityState === "hidden" || !navigator.onLine) return;
      const last = lastAttempt.current;
      if (last?.key === key && Date.now() - last.at < SYNC_INTERVAL_MS) return;
      syncNow();
    };
    syncIfDue();
    const interval = window.setInterval(syncIfDue, SYNC_INTERVAL_MS);
    document.addEventListener("visibilitychange", syncIfDue);
    window.addEventListener("online", syncIfDue);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", syncIfDue);
      window.removeEventListener("online", syncIfDue);
    };
  }, [accountId, folderId, key, syncNow]);

  return syncNow;
}
