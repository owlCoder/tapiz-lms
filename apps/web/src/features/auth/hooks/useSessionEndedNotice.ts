import { useState } from "react";
import type { SessionEndReason } from "@tapizlabs/sdk/auth";

/**
 * Storage key for a pending "you were signed out" notice.
 *
 * The reason has to outlive the navigation that follows it: the session ends inside an API
 * response handler, the app then unmounts everything and routes to `/login`, and a value held in
 * React state would not survive that. Session storage also covers the case where the sign-out is
 * followed by a full page load rather than a client-side route change.
 */
const NOTICE_KEY = "sessionEndedReason";

/** Records why the session ended, for the login page to read once it mounts. */
export function rememberSessionEnded(reason: SessionEndReason) {
  try {
    sessionStorage.setItem(NOTICE_KEY, reason);
  } catch {
    // Storage can be unavailable (private mode, blocked cookies). Losing the notice is
    // acceptable; the user is signed out either way and nothing else depends on it.
  }
}

/**
 * Reads and clears a pending sign-out notice.
 *
 * Cleared on read so the message appears exactly once. Leaving it would re-show the warning on
 * every later visit to the login page, which would train people to ignore it — the opposite of
 * what a security notice is for.
 *
 * Only `revoked` produces a notice. An ordinary expiry is the expected end of a session and
 * needs no explanation; announcing it would bury the case that actually matters.
 */
export function useSessionEndedNotice(): SessionEndReason | null {
  // Read and cleared in a lazy initializer rather than an effect: this is a one-shot value that
  // exists before the first render, so an effect would render once without it and then again
  // with it, and the consuming banner would visibly flash in.
  const [reason] = useState<SessionEndReason | null>(() => {
    try {
      const stored = sessionStorage.getItem(NOTICE_KEY);
      if (stored) sessionStorage.removeItem(NOTICE_KEY);
      return stored === "revoked" ? "revoked" : null;
    } catch {
      return null;
    }
  });

  return reason;
}
