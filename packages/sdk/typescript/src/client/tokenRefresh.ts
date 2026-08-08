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

/**
 * Why a session ended without the user asking it to.
 *
 * `revoked` is the case that matters: the server refused a refresh token that was already
 * spent, which means the whole token family was revoked because a copy of it was replayed.
 * `expired` is the ordinary end of a session. The UI phrases those very differently, so the
 * reason has to survive the trip out of here.
 */
export type SessionEndReason = "expired" | "revoked";

export const getStoredRefreshToken = () => {
  const { storage, auth } = getTapizSdkConfig();
  return storage.getItem(auth.refreshTokenStorageKey);
};

export const storeRefreshToken = (refreshToken: string | null | undefined) => {
  const { storage, auth } = getTapizSdkConfig();
  if (refreshToken) storage.setItem(auth.refreshTokenStorageKey, refreshToken);
  else storage.removeItem(auth.refreshTokenStorageKey);
};

const removeStoredAuthState = (reason: SessionEndReason = "expired") => {
  const { storage, events, auth } = getTapizSdkConfig();
  storage.removeItem(auth.tokenStorageKey);
  storage.removeItem(auth.refreshTokenStorageKey);
  storage.removeItem(auth.userStorageKey);
  storage.removeItem(auth.facultyLogoUrlStorageKey);
  events.dispatch(auth.authUpdatedEventName);
  // Dispatched after the state is already cleared, so a listener that navigates cannot race a
  // half-cleared session back into the app.
  events.dispatch(auth.sessionEndedEventName, { reason });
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
export const clearAuthStateForToken = (
  tokenUsed: string | null | undefined,
  reason: SessionEndReason = "expired",
) => {
  if (!tokenUsed) return;
  if (getStoredToken() !== tokenUsed) return;
  removeStoredAuthState(reason);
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

    // The API is the authority on access-token expiry. A device clock can be wrong by hours
    // (for example, a correct wall-clock value configured under the wrong time zone). Returning
    // null here would then omit Authorization from every request even though the API still
    // considers the token valid, producing an immediate post-login SESSION_EXPIRED loop.
    //
    // Send tokens that only the client clock considers expired and let the API's verified JWT
    // check decide. A real expiry is still handled by the 401 response interceptor, which clears
    // this exact stored token.
    if (secondsLeft <= 0) return token;
    if (role && !auth.refreshableRoles.includes(role)) return token;
    if (secondsLeft > auth.refreshThresholdSeconds) return token;
  } catch {
    return null;
  }

  if (!refreshInFlight) {
    const tokenUsed = token;
    // Send the stored refresh token when there is one. That is what selects the rotating branch
    // of `/auth/refresh`: the server spends this token, issues a replacement, and can therefore
    // detect a replay. Posting an empty body falls back to the bearer branch, which renews the
    // access token without rotating anything and so has no reuse detection at all.
    const refreshTokenUsed = getStoredRefreshToken();
    refreshInFlight = axios
      .post<{
        token: string; role: string; firstName: string; lastName: string;
        facultyLogoUrl?: string | null; refreshToken?: string | null;
      }>(
        `${baseUrls.restApi}/auth/refresh`,
        refreshTokenUsed ? { refreshToken: refreshTokenUsed } : {},
        { headers: { Authorization: `Bearer ${tokenUsed}` } },
      )
      .then((res) => {
        const newToken = res.data.token;
        storage.setItem(auth.tokenStorageKey, newToken);
        // Store the replacement immediately. The one just sent is now spent, so keeping it would
        // make the next refresh look like a replay and revoke the whole family.
        if (res.data.refreshToken) storage.setItem(auth.refreshTokenStorageKey, res.data.refreshToken);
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
      .catch((err: unknown) => {
        // A rejected refresh *token* means the server refused a credential it had issued: either
        // it was already spent (a replay, which revoked the family) or it was revoked outright.
        // Either way the user is being signed out for a security reason rather than by ordinary
        // expiry, and the UI says so. Without a refresh token there is nothing to distinguish,
        // so it stays the ordinary case.
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        const reason: SessionEndReason =
          refreshTokenUsed && (status === 401 || status === 403) ? "revoked" : "expired";
        clearAuthStateForToken(tokenUsed, reason);
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}
