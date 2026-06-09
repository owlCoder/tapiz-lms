import axios from "axios";
import { jwtDecode } from "jwt-decode";
import { getTapizSdkConfig } from "../config/sdkConfig";
import { toTapizApiError } from "../errors/TapizApiError";
import { storedAuthUserSchema } from "../models/auth/authUserSchema";

interface JwtClaims {
  exp: number;
  role?: string;
}

let refreshInFlight: Promise<string | null> | null = null;

const isAuthEndpoint = (url?: string) =>
  getTapizSdkConfig().auth.authEndpoints.some((endpoint) => url?.includes(endpoint));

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

async function tryRefreshToken(): Promise<string | null> {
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
    refreshInFlight = axios
      .post<{ token: string; role: string; firstName: string; lastName: string; facultyLogoUrl?: string | null }>(
        `${baseUrls.restApi}/auth/refresh`,
        {},
        { headers: { Authorization: `Bearer ${storage.getItem(auth.tokenStorageKey)}` } },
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
    return Promise.reject(toTapizApiError(err));
  },
);

export async function ensureFreshToken(): Promise<string | null> {
  const fresh = await tryRefreshToken();
  return fresh ?? getStoredToken();
}

export default apiClient;
