import { loadCredKey } from "./crypto";

let cachedKey: Buffer | undefined;

/**
 * Lazily parses + caches MAILBOX_CRED_KEY. Lazy (not module-top-level) so
 * that importing route modules never throws before the app has a chance to
 * read `.env` — but any route that actually needs the key will fail fast
 * with a clear error if it's missing/malformed.
 */
export function getCredKey(): Buffer {
  if (!cachedKey) {
    cachedKey = loadCredKey(process.env.MAILBOX_CRED_KEY);
  }
  return cachedKey;
}
