import type { Context } from "hono";

/** Token-bearing responses must never be retained by browser or intermediary caches. */
export function setTokenResponseNoStore(c: Context): void {
  c.header("Cache-Control", "no-store");
  c.header("Pragma", "no-cache");
}
