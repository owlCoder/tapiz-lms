// Locks the app for privileged roles after a period of inactivity, requiring a password re-entry.
// Assistants can enable a timeout in Settings. Faculty managers and admins use 30 minutes.
// Also locks proactively when the access token itself has expired (or is about to), so a staff
// member who leaves a tab open for hours sees the same re-auth prompt on refocus instead of acting
// on a stale dashboard and only discovering the dead token when a real request 401s.
import { useCallback, useEffect, useRef, useState } from "react";
import { jwtDecode } from "jwt-decode";
import { authService } from "@tapizlabs/sdk/auth";
import { useAuth } from "./useAuth";
import { STAFF_ROLES } from "../../../types/UserRole";
import { IDLE_LOCK_DISABLED_MINUTES, readStoredIdleLockMinutes, useSessionLockSetting } from "./useSessionLockSetting";

const CHECK_INTERVAL_MS = 30_000;
const ADMIN_IDLE_LOCK_MINUTES = 30;
const ACTIVITY_WRITE_THROTTLE_MS = 5_000;
export const IDLE_LOCK_STORAGE_KEY = "idleLock:lastActivity";
const STORAGE_KEY = IDLE_LOCK_STORAGE_KEY;
const LOCKED_ROLES = STAFF_ROLES;
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

function readLastActivity(): number | null {
  const stored = Number(localStorage.getItem(STORAGE_KEY));
  return Number.isFinite(stored) && stored > 0 ? stored : null;
}

/**
 * Staff roles get no silent token refresh (see `refreshableRoles` in the SDK's `sdkConfig` — a
 * deliberate security boundary, not an oversight), so their token simply goes stale in the
 * background. Reusing `Date.now()` against `exp` here has the same "device clock could be wrong"
 * caveat noted in `AuthContext`'s `initAuthState`, but the consequence of a false positive is only
 * an extra password prompt (not a wrongly-rejected valid session), which is an acceptable trade-off
 * for catching the common case proactively instead of via a failed request.
 */
function isTokenExpiredOrStale(token: string): boolean {
  try {
    const { exp } = jwtDecode<{ exp: number }>(token);
    return exp - Date.now() / 1000 <= 0;
  } catch {
    return true;
  }
}

export function useIdleLock() {
  const { user } = useAuth();
  const enabled = !!user && LOCKED_ROLES.includes(user.role);
  const isAssistant = user?.role === "assistant";
  const { data: setting } = useSessionLockSetting(user?.sub, enabled && isAssistant);
  const limitMinutes = isAssistant
    ? setting?.idleLockMinutes ?? (user?.sub !== undefined ? readStoredIdleLockMinutes(user.sub) : null) ?? IDLE_LOCK_DISABLED_MINUTES
    : ADMIN_IDLE_LOCK_MINUTES;
  const idleLimitMs = limitMinutes * 60_000;
  const idleLockEnabled = idleLimitMs > 0;

  // Locks immediately on load too, so a refresh can't bypass the lock.
  const [lockReason, setLockReason] = useState<"idle" | "expired" | null>(() => {
    if (!enabled || !user) return null;
    if (isTokenExpiredOrStale(user.token)) return "expired";
    if (!idleLockEnabled) return null;
    const last = readLastActivity();
    return last !== null && Date.now() - last > idleLimitMs ? "idle" : null;
  });
  if (!idleLockEnabled && lockReason === "idle") setLockReason(null);
  const locked = lockReason === "expired" || (idleLockEnabled && lockReason === "idle");
  const lastWriteRef = useRef(0);

  useEffect(() => {
    if (!enabled || !user) return;

    if (idleLockEnabled && !locked) localStorage.setItem(STORAGE_KEY, String(Date.now()));

    const markActivity = () => {
      if (locked) return;
      const now = Date.now();
      if (now - lastWriteRef.current < ACTIVITY_WRITE_THROTTLE_MS) return;
      lastWriteRef.current = now;
      localStorage.setItem(STORAGE_KEY, String(now));
    };

    const check = () => {
      if (isTokenExpiredOrStale(user.token)) { setLockReason("expired"); return; }
      if (!idleLockEnabled) return;
      const last = readLastActivity();
      if (last !== null && Date.now() - last > idleLimitMs) setLockReason("idle");
    };

    if (idleLockEnabled) ACTIVITY_EVENTS.forEach((ev) => window.addEventListener(ev, markActivity, { passive: true }));
    const intervalId = setInterval(check, CHECK_INTERVAL_MS);
    // Tab-refocus is the actual failure mode being fixed: a background tab's `setInterval` is
    // throttled, so a 12h-idle tab would otherwise not notice its token died until the user
    // acted on the stale dashboard and a real request 401'd. Checking again on visibility restores
    // catches it the moment the user comes back, before they click anything.
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      if (idleLockEnabled) ACTIVITY_EVENTS.forEach((ev) => window.removeEventListener(ev, markActivity));
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, locked, user, idleLockEnabled, idleLimitMs]);

  // Recheck the current session without creating a login/2FA challenge.
  // Expired or revoked sessions are rejected by the API and handled by the SDK.
  const unlock = useCallback(async (password: string) => {
    if (!user) return;
    await authService.unlockSession(password);
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
    setLockReason(null);
  }, [user]);

  return { enabled, locked, unlock };
}
