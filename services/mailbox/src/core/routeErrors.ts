import type { Context } from "hono";
import { MailboxError, type MailboxErrorReason } from "./imapConnection";

const STATUS_BY_REASON: Record<MailboxErrorReason, 400 | 401 | 404 | 408 | 502> = {
  AUTH_FAILED: 401,
  CONNECTION_FAILED: 502,
  TIMEOUT: 408,
  NOT_FOUND: 404,
};

/**
 * Maps a MailboxError (or unknown error) to a safe JSON response — never
 * leaks raw provider/exception text to the client, per repo rule.
 */
export function respondMailboxError(c: Context, err: unknown) {
  if (err instanceof MailboxError) {
    return c.json({ error: err.reason }, STATUS_BY_REASON[err.reason]);
  }
  console.error("[Mailbox Service] Unexpected error:", err);
  return c.json({ error: "CONNECTION_FAILED" as MailboxErrorReason }, 502);
}
