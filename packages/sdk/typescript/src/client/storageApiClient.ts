import axios from "axios";
import { getTapizSdkConfig } from "../config/sdkConfig";
import { toTapizApiError } from "../errors/TapizApiError";
import { ensureFreshToken } from "./apiClient";

/**
 * Dedicated axios instance for the standalone Tapiz Storage v2 service
 * (`tapiz-services/storage`), Admin plane (`/api/admin/*`).
 *
 * Storage is a separate Hono app with its own base URL (`baseUrls.storageApi`),
 * not part of `apps/api`'s OpenAPI generation pipeline — so this client is
 * hand-written, not generated. It reuses `apiClient`'s LMS OAuth Bearer JWT
 * (same `ensureFreshToken`/refresh flow — storage's admin plane validates that
 * same token locally via JWKS, per plan section 1) instead of the LMS API's
 * baseURL. Only the Admin plane belongs here: data-plane (`/api/v2/*`) calls
 * are service-to-service (LMS API -> storage) and never reach the browser.
 */
const storageApiClient = axios.create({
  headers: { "Content-Type": "application/json" },
});

storageApiClient.interceptors.request.use(async (config) => {
  const { baseUrls } = getTapizSdkConfig();
  if (!baseUrls.storageApi) {
    throw new Error("[tapiz-sdk] Missing required SDK base URL: baseUrls.storageApi. Call configureTapizSdk(...) with baseUrls.storageApi before using @tapizlabs/sdk/storage.");
  }
  config.baseURL = config.baseURL ?? baseUrls.storageApi;

  const token = await ensureFreshToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

storageApiClient.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(toTapizApiError(err)),
);

export default storageApiClient;
