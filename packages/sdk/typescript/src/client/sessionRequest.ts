import { getTapizSdkConfig } from "../config/sdkConfig";

/** Where the cookie session is opened, renewed and closed. Must be first-party to the web app. */
export const authBaseUrl = (): string => {
  const { baseUrls } = getTapizSdkConfig();
  return baseUrls.authApi ?? baseUrls.restApi;
};

/** Asks the API to keep the refresh token in its httpOnly cookie instead of the response body. */
export const COOKIE_SESSION_HEADERS = { "X-Tapiz-Session": "cookie" } as const;
