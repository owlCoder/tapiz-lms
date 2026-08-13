import { unloadAuthHeaders } from "@tapizlabs/sdk/auth";

/**
 * The only direct-fetch boundary used by feature hooks. Keepalive requests must be issued
 * synchronously during page lifecycle events; the normal SDK client cannot reliably finish them
 * after unload. Auth is still obtained through the SDK's unload-safe token helper.
 */
export function sendKeepaliveRequest(
  url: string,
  method: "DELETE" | "PATCH",
  body: unknown,
): void {
  const authHeaders = unloadAuthHeaders();
  if (!authHeaders) return;
  try {
    void fetch(url, {
      method,
      keepalive: true,
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify(body),
    });
  } catch {
    // Best effort: the server-side lease expiry remains the recovery path.
  }
}
