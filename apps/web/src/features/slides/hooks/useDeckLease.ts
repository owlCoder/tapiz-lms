import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "../../../lib/env";
import { deckService } from "@tapizlabs/sdk/decks";
import { unloadAuthHeaders } from "@tapizlabs/sdk/auth";

// Well inside the server's 30-min lease. Kept short deliberately: a few missed
// refreshes (sleep, flaky network) still recover long before the lease lapses.
const REFRESH_INTERVAL_MS = 45 * 1000;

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
  const authHeaders = unloadAuthHeaders();
  if (!authHeaders) return;
  try {
    void fetch(`${env.restApiUrl}/decks/${id}/lease`, {
      method: "DELETE",
      keepalive: true,
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ sessionId }),
    });
  } catch { /* best-effort */ }
}

/**
 * Acquires and periodically refreshes a per-deck edit lease. Mirrors `useDocumentLease` — same
 * server-side lease semantics, same 409-vs-transient error split. When `enabled` is false (no edit
 * permission, or no deck open) the lease is never taken and the editor stays read-only.
 */
export function useDeckLease(deckId: number | null, enabled: boolean): UseDeckLeaseResult {
  const [state, setState] = useState<DeckLeaseState>("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const sessionRef = useRef<string | null>(null);

  const acquire = useCallback((id: number) => {
    const session = crypto.randomUUID();
    sessionRef.current = session;
    setSessionId(session);
    setState("acquiring");

    let cancelled = false;
    deckService.acquireLease(id, session)
      .then(() => { if (!cancelled) setState("held"); })
      .catch((e) => { if (!cancelled) setState(isConflict(e) ? "denied" : "error"); });

    const timer = window.setInterval(() => {
      deckService.refreshLease(id, session)
        .then(() => { if (!cancelled) setState("held"); })
        .catch((e) => { if (!cancelled && isConflict(e)) setState("lost"); });
    }, REFRESH_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      releaseBeacon(id, session);
      sessionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (deckId == null || !enabled) {
      setSessionId(null); // eslint-disable-line react-hooks/set-state-in-effect
      setState("idle");
      return;
    }
    return acquire(deckId);
  }, [deckId, enabled, acquire]);

  return { state, sessionId, canEdit: state === "held" };
}
