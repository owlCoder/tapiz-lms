// Locks the app for privileged roles after a period of inactivity, requiring a password re-entry.
import { useCallback, useEffect, useRef, useState } from "react";
import { jwtDecode } from "jwt-decode";
import { authService } from "@tapizlabs/sdk/auth";
import { useAuth } from "./useAuth";
import type { UserRole } from "../../../types/UserRole";

const IDLE_LIMIT_MS = 15 * 60_000;
const CHECK_INTERVAL_MS = 30_000;
const ACTIVITY_WRITE_THROTTLE_MS = 5_000;
export const IDLE_LOCK_STORAGE_KEY = "idleLock:lastActivity";
const STORAGE_KEY = IDLE_LOCK_STORAGE_KEY;
const LOCKED_ROLES: UserRole[] = ["assistant", "faculty_manager", "super_admin"];
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;

function readLastActivity(): number | null {
  const stored = Number(localStorage.getItem(STORAGE_KEY));
  return Number.isFinite(stored) && stored > 0 ? stored : null;
}

export function useIdleLock() {
  const { user } = useAuth();
  const enabled = !!user && LOCKED_ROLES.includes(user.role);

  // Locks immediately on load too, so a refresh can't bypass the lock.
  const [locked, setLocked] = useState(() => {
    if (!enabled) return false;
    const last = readLastActivity();
    return last !== null && Date.now() - last > IDLE_LIMIT_MS;
  });
  const lastWriteRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    if (!locked) localStorage.setItem(STORAGE_KEY, String(Date.now()));

    const markActivity = () => {
      if (locked) return;
      const now = Date.now();
      if (now - lastWriteRef.current < ACTIVITY_WRITE_THROTTLE_MS) return;
      lastWriteRef.current = now;
      localStorage.setItem(STORAGE_KEY, String(now));
    };

    const check = () => {
      const last = readLastActivity();
      if (last !== null && Date.now() - last > IDLE_LIMIT_MS) setLocked(true);
    };

    ACTIVITY_EVENTS.forEach((ev) => window.addEventListener(ev, markActivity, { passive: true }));
    const intervalId = setInterval(check, CHECK_INTERVAL_MS);
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      ACTIVITY_EVENTS.forEach((ev) => window.removeEventListener(ev, markActivity));
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, locked]);

  // Re-verifies the password against the login endpoint; a resolved call
  // (token or a 2FA challenge) proves the password is correct. Throws on 401.
  const unlock = useCallback(async (password: string) => {
    if (!user) return;
    const { email } = jwtDecode<{ email: string }>(user.token);
    await authService.login(email, password);
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
    setLocked(false);
  }, [user]);

  return { enabled, locked, unlock };
}
