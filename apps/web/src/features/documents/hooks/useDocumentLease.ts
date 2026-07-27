import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "../../../lib/env";
import { documentService } from "@tapizlabs/sdk/documents";
import { unloadAuthHeaders } from "@tapizlabs/sdk/auth";
const REFRESH_INTERVAL_MS = 45 * 1000; // comfortably within the server's 2-min lease
/*
 * Retry cadence while the lease is NOT held. Much shorter than the refresh interval: a denied lease
 * is a user-visible read-only editor, and the usual cause (a previous tab's lease still running out
 * its 2-min TTL) resolves on its own, so polling every few seconds turns a dead session into a few
 * seconds of waiting instead of up to a full refresh interval.
 */
const RETRY_INTERVAL_MS = 5 * 1000;

export type LeaseState = "idle" | "acquiring" | "held" | "denied" | "lost" | "error";

/**
 * True only for a real lease conflict (409) - distinct from transport/server (5xx/network) errors.
 *
 * The SDK's response interceptor rewraps every failure as a `TapizApiError`, which carries a flat
 * `status`; the raw axios `response.status` this used to read does not survive that conversion, so
 * the check silently never matched and every genuine lock was reported as "server unreachable".
 * Both shapes are accepted so a caller passing an unwrapped axios error still works.
 */
function isConflict(e: unknown): boolean {
  const err = e as { status?: number; response?: { status?: number } };
  return err?.status === 409 || err?.response?.status === 409;
}

interface UseDocumentLeaseResult {
  state: LeaseState;
  sessionId: string | null;
  /** True when the user holds the lease and may edit. */
  canEdit: boolean;
}

function releaseBeacon(id: number, sessionId: string): void {
  // Best-effort: keepalive so it survives navigation; the server still expires the lease anyway.
  // An expired token is skipped rather than sent — the 2-min lease expiry is the fallback.
  const authHeaders = unloadAuthHeaders();
  if (!authHeaders) return;
  try {
    void fetch(`${env.restApiUrl}/documents/${id}/lease`, {
      method: "DELETE",
      keepalive: true,
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ sessionId }),
    });
  } catch { /* best-effort */ }
}

/**
 * Acquires and periodically refreshes a per-document edit lease. When `enabled` is false (no edit
 * permission) the lease is never taken and the editor stays read-only. On unmount it best-effort
 * releases so another tab/device need not wait for the 2-min expiry.
 */
export function useDocumentLease(documentId: number | null, enabled: boolean): UseDocumentLeaseResult {
  const [state, setState] = useState<LeaseState>("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  // Mirror of sessionId for the unmount cleanup, which must not depend on it as an effect input.
  const sessionRef = useRef<string | null>(null);
  /*
   * Mirror of state, so the timer can branch on it without being re-created on every change (which
   * would restart the timer and, with it, the lease session). Written through `applyState` together
   * with `setState` rather than from an effect: the timer reads it immediately after a transition,
   * and an effect-synced mirror would still hold the previous value at that point.
   */
  const stateRef = useRef<LeaseState>("idle");
  const applyState = useCallback((next: LeaseState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const acquire = useCallback((id: number) => {
    const session = crypto.randomUUID();
    sessionRef.current = session;
    setSessionId(session);
    applyState("acquiring");

    let cancelled = false;

    /*
     * Keep trying to take the lease instead of giving up after the first attempt.
     *
     * The old code called `acquireLease` exactly once: a document that was locked at open time (the
     * previous tab's lease had not expired yet, which is the common case after a reload - the 2-min
     * server TTL far outlives the page) stayed permanently read-only, every save 409'd, and the only
     * way out was a manual refresh timed to land after the expiry. Re-attempting on the same interval
     * as the refresh means the editor recovers on its own within one tick of the lease being free.
     */
    const tryAcquire = () => {
      documentService.acquireLease(id, session)
        .then(() => { if (!cancelled) applyState("held"); })
        // 409 = genuinely locked by someone else; other errors are transient transport/server issues.
        .catch((e) => { if (!cancelled) applyState(isConflict(e) ? "denied" : "error"); });
    };

    tryAcquire();

    /*
     * One self-rescheduling timer rather than a fixed interval, because holding and not-holding want
     * very different cadences: refresh slowly (45s, well inside the server's 2-min TTL) but retry
     * quickly (5s) while read-only, so the editor comes back on its own almost as soon as the other
     * lease lapses.
     */
    let timer = 0;
    const tick = () => {
      if (cancelled || sessionRef.current === null) return;

      /*
       * Not holding the lease means there is nothing to refresh - refreshing a session the server
       * never granted just 409s forever. Re-acquire instead, so "denied"/"lost"/"error" are all
       * recoverable states rather than dead ends.
       */
      if (stateRef.current === "held") {
        documentService.refreshLease(id, session)
          .then(() => { if (!cancelled) applyState("held"); })
          // Only a 409 means the lease was lost/taken. A transient error keeps the (still valid) lease.
          .catch((e) => { if (!cancelled && isConflict(e)) applyState("lost"); });
      } else {
        tryAcquire();
      }

      schedule();
    };
    const schedule = () => {
      if (cancelled) return;
      timer = window.setTimeout(
        tick,
        stateRef.current === "held" ? REFRESH_INTERVAL_MS : RETRY_INTERVAL_MS,
      );
    };
    schedule();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      releaseBeacon(id, session);
      sessionRef.current = null;
    };
  }, [applyState]);

  useEffect(() => {
    if (documentId == null || !enabled) {
      // Reset when editing is disabled (no permission / no document selected).
      setSessionId(null); // eslint-disable-line react-hooks/set-state-in-effect
      applyState("idle");
      return;
    }
    return acquire(documentId);
  }, [documentId, enabled, acquire, applyState]);

  return { state, sessionId, canEdit: state === "held" };
}
