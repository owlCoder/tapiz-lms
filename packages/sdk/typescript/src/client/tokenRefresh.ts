import axios from "axios";
import { jwtDecode } from "jwt-decode";
import { getTapizSdkConfig } from "../config/sdkConfig";
import { storedAuthUserSchema } from "../models/auth/authUserSchema";

interface JwtClaims {
  exp: number;
  role?: string;
}

let refreshInFlight: Promise<string | null> | null = null;

const getStoredToken = () => {
  const { storage, auth } = getTapizSdkConfig();
  return storage.getItem(auth.tokenStorageKey);
};

const removeStoredAuthState = () => {
  const { storage, events, auth } = getTapizSdkConfig();
  storage.removeItem(auth.tokenStorageKey);
  storage.removeItem(auth.userStorageKey);
  storage.removeItem(auth.facultyLogoUrlStorageKey);
  events.dispatch(auth.authUpdatedEventName);
};

/**
 * End the session only if the token that triggered the failure is STILL the
 * current stored token.
 *
 * - Bad/expired current token → it gets wiped → user is sent to /login and can
 *   re-authenticate (no "stuck logged-in but every request 401s" state).
 * - A stale in-flight request (or another tab) carrying an OLD token whose
 *   401 lands *after* a fresh login replaced the token → skipped, so it can't
 *   clobber the just-issued token (this was the intermittent "correct
 *   credentials bounce me back to /login" loop).
 * - A request with no token at all → never ends the session.
 */
export const clearAuthStateForToken = (tokenUsed: string | null | undefined) => {
  if (!tokenUsed) return;
  if (getStoredToken() !== tokenUsed) return;
  removeStoredAuthState();
};

/**
 * Seconds of remaining validity a token needs for a `keepalive` unload write to be worth sending.
 * `beforeunload` handlers are synchronous, so such a write cannot await a refresh — it must reuse
 * whatever token is already stored. A token expiring within this window is treated as unusable so
 * callers keep a longer-lived one primed instead (see `unloadAuthHeaders`).
 */
const UNLOAD_TOKEN_MIN_SECONDS_LEFT = 60;

/** Seconds left on the stored token, or `null` when absent/unparseable. */
function secondsLeftOnStoredToken(): { token: string; secondsLeft: number } | null {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const { exp } = jwtDecode<JwtClaims>(token);
    return { token, secondsLeft: exp - Date.now() / 1000 };
  } catch {
    return null;
  }
}

/**
 * Auth headers for a best-effort `keepalive` write sent from a `beforeunload`/`pagehide` handler.
 *
 * Such a handler cannot await `tryRefreshToken()` (the page is going away), so this returns the
 * stored token only when it has enough life left to be accepted by the API. It returns `null` when
 * the token is missing, expired, or about to expire — the caller should skip the write rather than
 * fire one that is guaranteed to 401 silently. Pair with `keepTokenFreshForUnload()` so a token is
 * actually primed while the page is open.
 */
export function unloadAuthHeaders(): Record<string, string> | null {
  const stored = secondsLeftOnStoredToken();
  if (!stored || stored.secondsLeft < UNLOAD_TOKEN_MIN_SECONDS_LEFT) return null;
  return { Authorization: `Bearer ${stored.token}` };
}

/**
 * Keeps the stored access token far enough from expiry that an unload-time `keepalive` write can
 * still use it (see `unloadAuthHeaders`).
 *
 * The request interceptor only refreshes on demand, so a page that sits idle with no API traffic
 * (an open quiz attempt, a document being typed into) can drift past expiry and lose its unload
 * write. This polls cheaply — a decode, no network — and only calls `tryRefreshToken()` once the
 * token is inside the configured refresh threshold. Also refreshes when the tab becomes visible
 * again, since timers are throttled in background tabs.
 *
 * Returns a teardown function; intended for a `useEffect` that is active only while the page holds
 * unsaved work.
 */
export function keepTokenFreshForUnload(): () => void {
  const check = () => {
    const stored = secondsLeftOnStoredToken();
    if (!stored || stored.secondsLeft <= 0) return;
    const { auth } = getTapizSdkConfig();
    if (stored.secondsLeft > auth.refreshThresholdSeconds) return;
    void tryRefreshToken();
  };

  const onVisibilityChange = () => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") check();
  };

  check();
  const timer = setInterval(check, 60 * 1000);
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  return () => {
    clearInterval(timer);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
  };
}

export async function tryRefreshToken(): Promise<string | null> {
  const { storage, events, auth, baseUrls } = getTapizSdkConfig();
  const token = storage.getItem(auth.tokenStorageKey);
  if (!token) return null;

  try {
    const { exp, role } = jwtDecode<JwtClaims>(token);
    const secondsLeft = exp - Date.now() / 1000;

    if (secondsLeft <= 0) return null;
    if (role && !auth.refreshableRoles.includes(role)) return token;
    if (secondsLeft > auth.refreshThresholdSeconds) return token;
  } catch {
    return null;
  }

  if (!refreshInFlight) {
    const tokenUsed = token;
    refreshInFlight = axios
      .post<{ token: string; role: string; firstName: string; lastName: string; facultyLogoUrl?: string | null }>(
        `${baseUrls.restApi}/auth/refresh`,
        {},
        { headers: { Authorization: `Bearer ${tokenUsed}` } },
      )
      .then((res) => {
        const newToken = res.data.token;
        storage.setItem(auth.tokenStorageKey, newToken);
        if (res.data.facultyLogoUrl != null) {
          storage.setItem(auth.facultyLogoUrlStorageKey, res.data.facultyLogoUrl);
        }
        const stored = storage.getItem(auth.userStorageKey);
        if (stored) {
          try {
            const parsedUser = storedAuthUserSchema.safeParse(JSON.parse(stored));
            if (parsedUser.success) {
              storage.setItem(auth.userStorageKey, JSON.stringify({ ...parsedUser.data, token: newToken }));
            } else {
              storage.removeItem(auth.userStorageKey);
            }
          } catch {
            storage.removeItem(auth.userStorageKey);
          }
        }
        events.dispatch(auth.authUpdatedEventName);
        return newToken;
      })
      .catch(() => {
        clearAuthStateForToken(tokenUsed);
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}
