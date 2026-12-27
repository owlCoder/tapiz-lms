import axios from "axios";
import { getTapizSdkConfig } from "../config/sdkConfig";
import { toTapizApiError } from "../errors/TapizApiError";
import { tryRefreshToken, clearAuthStateForToken } from "./tokenRefresh";
import { getAccessToken } from "./accessToken";
import { getActingFaculty } from "./actingFaculty";
import { authBaseUrl, COOKIE_SESSION_HEADERS } from "./sessionRequest";

const isAuthEndpoint = (url?: string) =>
  getTapizSdkConfig().auth.authEndpoints.some((endpoint) => url?.includes(endpoint));

/** Sign-ins that answer with the session cookie. */
const opensSession = (url = "") =>
  ["/auth/login", "/auth/verify-2fa", "/auth/admin/totp/confirm"].includes(url) || url.startsWith("/auth/qr/poll/");

/** Per-request marker holding the token actually attached, read back on 401. */
type AuthedRequestConfig = { tapizAuthToken?: string };

const apiClient = axios.create({
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use(async (config) => {
  if (opensSession(config.url)) {
    config.baseURL = authBaseUrl();
    config.withCredentials = true;
    config.headers.set(COOKIE_SESSION_HEADERS);
  }
  config.baseURL = config.baseURL ?? getTapizSdkConfig().baseUrls.restApi;
  const facultyId = getActingFaculty();
  if (facultyId) config.headers.set("X-Tapiz-Faculty", String(facultyId));
  if (isAuthEndpoint(config.url)) {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      (config as AuthedRequestConfig).tapizAuthToken = token;
    }
    return config;
  }

  const freshToken = await tryRefreshToken();
  if (freshToken) {
    config.headers.Authorization = `Bearer ${freshToken}`;
    (config as AuthedRequestConfig).tapizAuthToken = freshToken;
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url;
    const isSafe = getTapizSdkConfig().auth.safe401Endpoints.some((safeEndpoint) => url?.includes(safeEndpoint));
    if (err.response?.status === 401 && !isAuthEndpoint(url) && !isSafe) {
      clearAuthStateForToken((err.config as AuthedRequestConfig | undefined)?.tapizAuthToken);
    }
    return Promise.reject(toTapizApiError(err));
  },
);

export async function ensureFreshToken(): Promise<string | null> {
  const fresh = await tryRefreshToken();
  return fresh ?? getAccessToken();
}

export default apiClient;
