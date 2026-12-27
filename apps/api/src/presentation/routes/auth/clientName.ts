import type { Context } from "hono";
import { ANDROID_ADMIN_CLIENT } from "../../../Domain/types";

/** Retains only a coarse client category; raw user agents, IPs, and location are never stored. */
export function clientName(c: Context): string {
  const declared = c.req.header("x-tapiz-client");
  if (declared === "android") return "Android app";
  if (declared === "android-admin") return ANDROID_ADMIN_CLIENT;
  const userAgent = c.req.header("user-agent")?.toLowerCase() ?? "";
  return /mobile|android|iphone|ipad/.test(userAgent) ? "Mobile browser" : "Web browser";
}
