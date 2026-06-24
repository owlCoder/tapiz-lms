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
