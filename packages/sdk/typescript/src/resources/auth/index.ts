export * from "./authService";
// Unload-safe auth primitives for `keepalive` writes fired from `beforeunload`/`pagehide`
// (a synchronous handler cannot await the interceptor's refresh).
export { unloadAuthHeaders, keepTokenFreshForUnload, refreshSession, endSession } from "../../client/tokenRefresh";
export { getAccessToken, setAccessToken } from "../../client/accessToken";
export type { SessionEndReason } from "../../client/tokenRefresh";
