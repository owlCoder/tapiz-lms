// Axios instance with auth-token injection and proactive JWT refresh interceptors.
import axios from "axios";
import { jwtDecode } from "jwt-decode";

interface JwtClaims {
  exp: number;
}

const REFRESH_THRESHOLD_SECONDS = 30 * 60;

let refreshInFlight: Promise<string | null> | null = null;

export const AUTH_ENDPOINTS = ["/auth/login", "/auth/refresh", "/auth/register"] as const;
export const SAFE_401_ENDPOINTS = ["/auth/2fa/totp/confirm"] as const;

export const isAuthEndpoint = (url?: string) =>
  AUTH_ENDPOINTS.some((e) => url?.includes(e));

async function tryRefreshToken(): Promise<string | null> {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const { exp } = jwtDecode<JwtClaims>(token);
    const secondsLeft = exp - Date.now() / 1000;

    if (secondsLeft <= 0) return null;
    if (secondsLeft > REFRESH_THRESHOLD_SECONDS) return token;
  } catch {
    return null;
  }

  if (!refreshInFlight) {
    refreshInFlight = axios
      .post<{ token: string; role: string; firstName: string; lastName: string }>(
        `${import.meta.env.VITE_API_URL ?? "/api"}/auth/refresh`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } },
      )
      .then((res) => {
        const newToken = res.data.token;
        localStorage.setItem("token", newToken);
        const stored = localStorage.getItem("user");
        if (stored) {
          const user = JSON.parse(stored);
          user.token = newToken;
          localStorage.setItem("user", JSON.stringify(user));
        }
        return newToken;
      })
      .catch(() => localStorage.getItem("token"))
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "/api",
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
      window.location.href = "/login";
    }
    return Promise.reject(err);
  },
);

export default apiClient;
