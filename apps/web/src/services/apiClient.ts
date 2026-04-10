import axios from "axios";
import { jwtDecode } from "jwt-decode";

interface JwtClaims {
  exp: number;
}

/** Seconds before expiry at which we proactively refresh the token. */
const REFRESH_THRESHOLD_SECONDS = 30 * 60; // 30 minutes

/** True while a refresh call is in flight — prevents concurrent refreshes. */
let refreshInFlight: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const { exp } = jwtDecode<JwtClaims>(token);
    const secondsLeft = exp - Date.now() / 1000;

    // Token already expired — cannot refresh
    if (secondsLeft <= 0) return null;

    // Still has plenty of time left — no refresh needed
    if (secondsLeft > REFRESH_THRESHOLD_SECONDS) return token;
  } catch {
    return null;
  }

  // Issue a single refresh request; reuse the promise if already in flight
  if (!refreshInFlight) {
    refreshInFlight = axios
      .post<{ token: string; role: string; firstName: string; lastName: string }>(
        `${import.meta.env.VITE_API_URL ?? "/api"}/auth/refresh`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      )
      .then((res) => {
        const newToken = res.data.token;
        localStorage.setItem("token", newToken);
        // Persist updated user object so AuthContext stays in sync
        const stored = localStorage.getItem("user");
        if (stored) {
          const user = JSON.parse(stored);
          user.token = newToken;
          localStorage.setItem("user", JSON.stringify(user));
        }
        return newToken;
      })
      .catch(() => {
        // Refresh failed — let the request proceed with the old token;
        // the response interceptor will handle a 401 if it comes back.
        return token;
      })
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

// Attach token — refresh proactively if it is close to expiring
apiClient.interceptors.request.use(async (config) => {
  const isAuthEndpoint =
    config.url?.includes("/auth/login") ||
    config.url?.includes("/auth/refresh") ||
    config.url?.includes("/auth/register");

  if (isAuthEndpoint) {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  }

  const freshToken = await tryRefreshToken();
  if (freshToken) config.headers.Authorization = `Bearer ${freshToken}`;
  return config;
});

// On 401 from a non-auth endpoint, clear session and redirect
apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthEndpoint =
      err.config?.url?.includes("/auth/login") ||
      err.config?.url?.includes("/auth/refresh");

    if (err.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  },
);

export default apiClient;
