// Axios instance with auth-token injection and proactive JWT refresh interceptors.
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import { env } from "../config/env";
import { storedAuthUserSchema } from "../models/auth/authUserSchema";

interface JwtClaims {
  exp: number;
  role?: string;
}

const REFRESH_THRESHOLD_SECONDS = 30 * 60;

// Backend `/auth/refresh` only issues new tokens for these roles; faculty_manager and
// super_admin get a 403. Attempting refresh for them would fail and wipe a still-valid
// token, kicking the user to /login mid-session — so skip refresh for unsupported roles.
const REFRESHABLE_ROLES = new Set(["assistant", "student"]);

let refreshInFlight: Promise<string | null> | null = null;

const AUTH_ENDPOINTS = ["/auth/login", "/auth/refresh", "/auth/register", "/auth/verify-2fa", "/auth/admin/totp/init", "/auth/admin/totp/confirm"] as const;
const SAFE_401_ENDPOINTS = ["/auth/2fa/totp/confirm"] as const;

const isAuthEndpoint = (url?: string) =>
  AUTH_ENDPOINTS.some((e) => url?.includes(e));

async function tryRefreshToken(): Promise<string | null> {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const { exp, role } = jwtDecode<JwtClaims>(token);
    const secondsLeft = exp - Date.now() / 1000;

    if (secondsLeft <= 0) return null;
    // Unsupported roles can't refresh; keep using the token until it actually expires.
    if (role && !REFRESHABLE_ROLES.has(role)) return token;
    if (secondsLeft > REFRESH_THRESHOLD_SECONDS) return token;
  } catch {
    return null;
  }

  if (!refreshInFlight) {
    refreshInFlight = axios
      .post<{ token: string; role: string; firstName: string; lastName: string; facultyLogoUrl?: string | null }>(
        `${env.VITE_API_URL}/auth/refresh`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } },
      )
      .then((res) => {
        const newToken = res.data.token;
        localStorage.setItem("token", newToken);
        if (res.data.facultyLogoUrl != null) {
          localStorage.setItem("facultyLogoUrl", res.data.facultyLogoUrl);
        }
        const stored = localStorage.getItem("user");
        if (stored) {
          try {
            const parsedUser = storedAuthUserSchema.safeParse(JSON.parse(stored));
            if (parsedUser.success) {
              localStorage.setItem("user", JSON.stringify({ ...parsedUser.data, token: newToken }));
            } else {
              localStorage.removeItem("user");
            }
          } catch {
            localStorage.removeItem("user");
          }
        }
        window.dispatchEvent(new Event("auth-updated"));
        return newToken;
      })
      .catch(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("facultyLogoUrl");
        window.dispatchEvent(new Event("auth-updated"));
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

const apiClient = axios.create({
  baseURL: env.VITE_API_URL,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use(async (config) => {
  if (isAuthEndpoint(config.url)) {
    const token = localStorage.getItem("token");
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
    const isSafe = SAFE_401_ENDPOINTS.some((safe) => url?.includes(safe));
    if (err.response?.status === 401 && !isAuthEndpoint(url) && !isSafe) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("facultyLogoUrl");
      window.dispatchEvent(new Event("auth-updated"));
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
  return fresh ?? localStorage.getItem("token");
}

export default apiClient;
