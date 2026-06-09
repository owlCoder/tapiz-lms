// Axios instance with auth-token injection and proactive JWT refresh interceptors.
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import { getTapizSdkConfig } from "../config/sdkConfig";
import { storedAuthUserSchema } from "../models/auth/authUserSchema";

interface JwtClaims {
  exp: number;
  role?: string;
}

let refreshInFlight: Promise<string | null> | null = null;

const isAuthEndpoint = (url?: string) =>
  getTapizSdkConfig().auth.authEndpoints.some((endpoint) => url?.includes(endpoint));

const getStoredToken = () => localStorage.getItem(getTapizSdkConfig().auth.tokenStorageKey);

const removeStoredAuthState = () => {
  const { tokenStorageKey, userStorageKey, facultyLogoUrlStorageKey, authUpdatedEventName } = getTapizSdkConfig().auth;
  localStorage.removeItem(tokenStorageKey);
  localStorage.removeItem(userStorageKey);
  localStorage.removeItem(facultyLogoUrlStorageKey);
  window.dispatchEvent(new Event(authUpdatedEventName));
};

async function tryRefreshToken(): Promise<string | null> {
  const config = getTapizSdkConfig().auth;
  const token = localStorage.getItem(config.tokenStorageKey);
  if (!token) return null;

  try {
    const { exp, role } = jwtDecode<JwtClaims>(token);
    const secondsLeft = exp - Date.now() / 1000;

    if (secondsLeft <= 0) return null;
    // Unsupported roles can't refresh; keep using the token until it actually expires.
    if (role && !config.refreshableRoles.includes(role)) return token;
    if (secondsLeft > config.refreshThresholdSeconds) return token;
  } catch {
    return null;
  }

  if (!refreshInFlight) {
    refreshInFlight = axios
      .post<{ token: string; role: string; firstName: string; lastName: string; facultyLogoUrl?: string | null }>(
        `${getTapizSdkConfig().baseUrls.restApi}/auth/refresh`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem(config.tokenStorageKey)}` } },
      )
      .then((res) => {
        const newToken = res.data.token;
        localStorage.setItem(config.tokenStorageKey, newToken);
        if (res.data.facultyLogoUrl != null) {
          localStorage.setItem(config.facultyLogoUrlStorageKey, res.data.facultyLogoUrl);
        }
        const stored = localStorage.getItem(config.userStorageKey);
        if (stored) {
          try {
            const parsedUser = storedAuthUserSchema.safeParse(JSON.parse(stored));
            if (parsedUser.success) {
              localStorage.setItem(config.userStorageKey, JSON.stringify({ ...parsedUser.data, token: newToken }));
            } else {
              localStorage.removeItem(config.userStorageKey);
            }
          } catch {
            localStorage.removeItem(config.userStorageKey);
          }
        }
        window.dispatchEvent(new Event(config.authUpdatedEventName));
        return newToken;
      })
      .catch(() => {
        removeStoredAuthState();
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

const apiClient = axios.create({
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use(async (config) => {
  config.baseURL = config.baseURL ?? getTapizSdkConfig().baseUrls.restApi;
  if (isAuthEndpoint(config.url)) {
    const token = getStoredToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  }

  const freshToken = await tryRefreshToken();
  if (freshToken) config.headers.Authorization = `Bearer ${freshToken}`;
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url;
    const isSafe = getTapizSdkConfig().auth.safe401Endpoints.some((safeEndpoint) => url?.includes(safeEndpoint));
    if (err.response?.status === 401 && !isAuthEndpoint(url) && !isSafe) {
      removeStoredAuthState();
    }
    return Promise.reject(err);
  },
);

/**
 * Returns a valid (proactively refreshed when near expiry) token for callers that bypass
 * `apiClient` — e.g. direct `fetch` to tapiz-pdf-api with the user's JWT. Falls back to the stored
 * token if refresh is not needed or fails. Reuses the same in-flight refresh as the interceptor.
 */
export async function ensureFreshToken(): Promise<string | null> {
  const fresh = await tryRefreshToken();
  return fresh ?? getStoredToken();
}

export default apiClient;
