import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "../../../lib/env";
import { deckService } from "@tapizlabs/sdk/decks";
import { sendKeepaliveRequest } from "../../../lib/keepaliveTransport";

// Well inside the server's 30-min lease. Kept short deliberately: a few missed
// refreshes (sleep, flaky network) still recover long before the lease lapses.
const REFRESH_INTERVAL_MS = 45 * 1000;
// Retry cadence while the lease is NOT held, so a read-only editor comes back on its own within a
// few seconds of the other editor leaving (same reasoning as `useDocumentLease`).
const RETRY_INTERVAL_MS = 5 * 1000;

export type DeckLeaseState = "idle" | "acquiring" | "held" | "denied" | "lost" | "error";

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

interface UseDeckLeaseResult {
  state: DeckLeaseState;
  sessionId: string | null;
  /** True when the user holds the lease and may edit. */
  canEdit: boolean;
}

function releaseBeacon(id: number, sessionId: string): void {
  // Best-effort: keepalive so it survives navigation; the server still expires the lease anyway.
  sendKeepaliveRequest(`${env.restApiUrl}/decks/${id}/lease`, "DELETE", { sessionId });
}

/**
 * Acquires and periodically refreshes a per-deck edit lease. Mirrors `useDocumentLease` — same
 * server-side lease semantics, same 409-vs-transient error split, same recovery: while the lease is
 * not held it keeps re-acquiring instead of refreshing a session the server never granted. When
 * `enabled` is false (no edit permission, locked, or no deck open) the lease is never taken and the
 * editor stays read-only.
 */
export function useDeckLease(deckId: number | null, enabled: boolean): UseDeckLeaseResult {
  const [state, setState] = useState<DeckLeaseState>("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const sessionRef = useRef<string | null>(null);
  // Mirror of state so the timer can branch on it without being re-created on every change.
  const stateRef = useRef<DeckLeaseState>("idle");
  const applyState = useCallback((next: DeckLeaseState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const acquire = useCallback((id: number) => {
    const session = crypto.randomUUID();
    sessionRef.current = session;
    setSessionId(session);
    applyState("acquiring");

    let cancelled = false;
    const tryAcquire = () => {
      deckService.acquireLease(id, session)
        .then(() => { if (!cancelled) applyState("held"); })
        .catch((e) => { if (!cancelled) applyState(isConflict(e) ? "denied" : "error"); });
    };
    tryAcquire();

    let timer = 0;
    const tick = () => {
      if (cancelled || sessionRef.current === null) return;
      if (stateRef.current === "held") {
        deckService.refreshLease(id, session)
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
      timer = window.setTimeout(tick, stateRef.current === "held" ? REFRESH_INTERVAL_MS : RETRY_INTERVAL_MS);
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
    if (deckId == null || !enabled) {
      setSessionId(null); // eslint-disable-line react-hooks/set-state-in-effect
      applyState("idle");
      return;
    }
    return acquire(deckId);
  }, [deckId, enabled, acquire, applyState]);

  return { state, sessionId, canEdit: state === "held" };
}
