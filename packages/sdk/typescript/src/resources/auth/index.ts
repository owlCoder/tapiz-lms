export * from "./authService";
// Unload-safe auth primitives for `keepalive` writes fired from `beforeunload`/`pagehide`
// (a synchronous handler cannot await the interceptor's refresh).
export { unloadAuthHeaders, keepTokenFreshForUnload } from "../../client/tokenRefresh";
