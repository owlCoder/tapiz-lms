import axios from "axios";
import { getTapizSdkConfig } from "../config/sdkConfig";
import { accessTokenSecondsLeft, getAccessToken, setAccessToken } from "./accessToken";
import { authBaseUrl, COOKIE_SESSION_HEADERS } from "./sessionRequest";

/** Keys of earlier releases, which kept both tokens in storage. */
const LEGACY_TOKEN_KEY = "token";
const LEGACY_REFRESH_KEY = "refreshToken";
/** One refresh at a time across all tabs: a refresh token can be spent only once. */
const REFRESH_LOCK = "tapiz-session-refresh";

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Why a session ended without the user asking it to.
 *
 * `revoked` is the case that matters: the server refused a refresh token that was already
 * spent, which means the whole token family was revoked because a copy of it was replayed.
 * `expired` is the ordinary end of a session. The UI phrases those very differently, so the
 * reason has to survive the trip out of here.
 */
export type SessionEndReason = "expired" | "revoked";

const cookieRequest = () => ({ headers: COOKIE_SESSION_HEADERS, withCredentials: true });

/** The stored profile is the hint that a session cookie may exist. It holds no secret. */
export const hasSessionHint = (): boolean => {
  const { storage, auth } = getTapizSdkConfig();
  return storage.getItem(auth.userStorageKey) !== null;
};

const forgetLegacyTokens = () => {
  const { storage } = getTapizSdkConfig();
  storage.removeItem(LEGACY_TOKEN_KEY);
  storage.removeItem(LEGACY_REFRESH_KEY);
};

const removeAuthState = (reason: SessionEndReason) => {
  const { storage, events, auth } = getTapizSdkConfig();
  setAccessToken(null);
  forgetLegacyTokens();
  storage.removeItem(auth.userStorageKey);
  storage.removeItem(auth.facultyLogoUrlStorageKey);
  events.dispatch(auth.authUpdatedEventName);
  // Dispatched after the state is already cleared, so a listener that navigates cannot race a
  // half-cleared session back into the app.
  events.dispatch(auth.sessionEndedEventName, { reason });
};

/**
 * End the session only if the token that triggered the failure is STILL the current one. A stale
 * request carrying an old token whose 401 lands after a fresh login must not clobber it, and a
 * request with no token never ends anything.
 */
export const clearAuthStateForToken = (
  tokenUsed: string | null | undefined,
  reason: SessionEndReason = "expired",
) => {
  if (!tokenUsed) return;
  if (getAccessToken() !== tokenUsed) return;
  removeAuthState(reason);
};

/**
 * Seconds of remaining validity a token needs for a `keepalive` unload write to be worth sending.
 * `beforeunload` handlers are synchronous, so such a write cannot await a refresh — it must reuse
 * whatever token is already held.
 */
const UNLOAD_TOKEN_MIN_SECONDS_LEFT = 60;

/**
 * Auth headers for a best-effort `keepalive` write sent from a `beforeunload`/`pagehide` handler.
 * Returns `null` when there is no token or it is about to expire: the caller should skip the write
 * rather than fire one that is guaranteed to 401. Pair with `keepTokenFreshForUnload()`.
 */
export function unloadAuthHeaders(): Record<string, string> | null {
  const token = getAccessToken();
  const secondsLeft = accessTokenSecondsLeft();
  if (!token || secondsLeft === null || secondsLeft < UNLOAD_TOKEN_MIN_SECONDS_LEFT) return null;
  return { Authorization: `Bearer ${token}` };
}

/**
 * Keeps the access token far enough from expiry that an unload-time `keepalive` write can
 * still use it (see `unloadAuthHeaders`).
 *
 * The request interceptor only refreshes on demand, so a page that sits idle with no API traffic
 * (an open quiz attempt, a document being typed into) can drift past expiry and lose its unload
 * write. This polls cheaply: `tryRefreshToken()` only goes to the network once the token is
 * inside the configured refresh threshold. Also refreshes when the tab becomes visible
 * again, since timers are throttled in background tabs.
 *
 * Returns a teardown function; intended for a `useEffect` that is active only while the page holds
 * unsaved work.
 */
export function keepTokenFreshForUnload(): () => void {
  const check = () => {
    if (getAccessToken()) void tryRefreshToken();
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

/** The access token to send, renewed first when it is missing or close to expiry. */
export async function tryRefreshToken(): Promise<string | null> {
  const token = getAccessToken();
  if (token) {
    const secondsLeft = accessTokenSecondsLeft();
    if (secondsLeft === null || secondsLeft > getTapizSdkConfig().auth.refreshThresholdSeconds) return token;
  } else if (!hasSessionHint()) {
    return null;
  }
  return refreshSession();
}

/** Trades the refresh cookie for a new access token, one caller at a time. */
export function refreshSession(): Promise<string | null> {
  refreshInFlight ??= withTabLock(exchange).finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/** Closes the session on the server too, so its cookie and access tokens stop working. */
export async function endSession(): Promise<void> {
  await withTabLock(async () => {
    try {
      await axios.post(`${authBaseUrl()}/auth/logout`, {}, cookieRequest());
    } catch {
      // Offline or already gone: the local sign-out must still happen.
    }
    setAccessToken(null);
    forgetLegacyTokens();
    return null;
  });
}

function withTabLock(run: () => Promise<string | null>): Promise<string | null> {
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
  return locks ? (locks.request(REFRESH_LOCK, run) as Promise<string | null>) : run();
}

async function exchange(): Promise<string | null> {
  const { storage, events, auth } = getTapizSdkConfig();
  const tokenUsed = getAccessToken();
  // A session from before the cookie: handed over once, then removed from storage.
  const legacy = storage.getItem(LEGACY_REFRESH_KEY);
  try {
    const res = await axios.post<{ token: string; facultyLogoUrl?: string | null }>(
      `${authBaseUrl()}/auth/refresh`,
      legacy ? { refreshToken: legacy } : {},
      cookieRequest(),
    );
    forgetLegacyTokens();
    setAccessToken(res.data.token);
    if (res.data.facultyLogoUrl != null) storage.setItem(auth.facultyLogoUrlStorageKey, res.data.facultyLogoUrl);
    events.dispatch(auth.authUpdatedEventName);
    return res.data.token;
  } catch (err: unknown) {
    const response = axios.isAxiosError(err) ? err.response : undefined;
    // Unreachable or failing server: the session may well be fine, so keep it.
    if (response?.status !== 401 && response?.status !== 403) return getAccessToken();
    // A newer sign-in replaced this session while the request was on its way.
    if (getAccessToken() !== tokenUsed) return getAccessToken();
    // `INVALID` means a credential the server had issued was refused: it was already spent (a
    // replay, which revokes the family) or revoked. The UI says so instead of "expired".
    const code = (response.data as { code?: string } | undefined)?.code;
    removeAuthState(code === "REFRESH_TOKEN_INVALID" ? "revoked" : "expired");
    return null;
  }
}
