import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "../../../lib/env";
import { documentService } from "@tapizlabs/sdk/documents";
import { unloadAuthHeaders } from "@tapizlabs/sdk/auth";
const REFRESH_INTERVAL_MS = 45 * 1000; // comfortably within the server's 2-min lease

export type LeaseState = "idle" | "acquiring" | "held" | "denied" | "lost" | "error";

/** True only for a real lease conflict (409) - distinct from transport/server (5xx/network) errors. */
function isConflict(e: unknown): boolean {
  return (e as { response?: { status?: number } })?.response?.status === 409;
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

  const acquire = useCallback((id: number) => {
    const session = crypto.randomUUID();
    sessionRef.current = session;
    setSessionId(session);
    setState("acquiring");

    let cancelled = false;
    documentService.acquireLease(id, session)
      .then(() => { if (!cancelled) setState("held"); })
      // 409 = genuinely locked by someone else; other errors are transient transport/server issues.
      .catch((e) => { if (!cancelled) setState(isConflict(e) ? "denied" : "error"); });

    const timer = window.setInterval(() => {
      documentService.refreshLease(id, session)
        .then(() => { if (!cancelled) setState("held"); })
        // Only a 409 means the lease was lost/taken. A transient error keeps the (still valid) lease.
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
    if (documentId == null || !enabled) {
      // Reset when editing is disabled (no permission / no document selected).
      setSessionId(null); // eslint-disable-line react-hooks/set-state-in-effect
      setState("idle");
      return;
    }
    return acquire(documentId);
  }, [documentId, enabled, acquire]);

  return { state, sessionId, canEdit: state === "held" };
}
