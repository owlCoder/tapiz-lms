import { createHash } from "node:crypto";
import type { Context } from "hono";

/**
 * Conditional-GET support for JSON read endpoints.
 *
 * Deliberately NOT a server-side cache: nothing is stored, so a response can never go stale. The
 * handler still runs and still reads current data — the only thing skipped is re-sending an
 * identical body the client already holds. That trade (no staleness risk, no invalidation to keep
 * in sync with mutations) is what makes this safe on endpoints whose data changes through many
 * different write paths.
 *
 * Weak validators (`W/"…"`) are used because the comparison is on serialized content, not on a
 * byte-exact representation.
 */

/** Content-derived ETag for a JSON-serializable payload. */
export function computeEtag(payload: unknown): string {
  const hash = createHash("sha1").update(JSON.stringify(payload) ?? "null").digest("base64url");
  return `W/"${hash}"`;
}

/**
 * True when the client's `If-None-Match` already covers `etag`, i.e. the caller may answer 304.
 *
 * Handles the comma-separated list form and `*`, and compares ignoring the `W/` prefix so a weak
 * and strong form of the same tag still match (RFC 9110 weak comparison).
 */
export function isNotModified(c: Context, etag: string): boolean {
  const header = c.req.header("if-none-match");
  if (!header) return false;
  if (header.trim() === "*") return true;

  const normalize = (tag: string): string => tag.trim().replace(/^W\//, "");
  const target = normalize(etag);
  return header.split(",").some((candidate) => normalize(candidate) === target);
}

/**
 * Marks a response as revalidate-on-every-request and privately cacheable.
 *
 * `no-cache` is what keeps this correct: the browser must re-ask the server every time (so a
 * published change is picked up immediately) and only reuses its copy when the server itself
 * answers 304. `private` keeps per-user timetables out of shared proxy caches.
 */
export const REVALIDATE_CACHE_CONTROL = "private, no-cache";

/** Sets the validator headers shared by the 200 and 304 branches. */
export function setValidatorHeaders(c: Context, etag: string): void {
  c.header("ETag", etag);
  c.header("Cache-Control", REVALIDATE_CACHE_CONTROL);
}
