import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { CookieOptions } from "hono/utils/cookie";
import jwt from "jsonwebtoken";
import { resolveAllowedOrigins } from "../../../shared/config";

/**
 * The web app's refresh token lives in an httpOnly cookie, so no script can read it. It asks for
 * that with `X-Tapiz-Session: cookie`; the Android apps send nothing and keep getting the token
 * in the body.
 */
const COOKIE = "tapiz_refresh";
/** Staff browsers stay signed in for a working day at most. */
const STAFF_MAX_AGE_SECONDS = 8 * 60 * 60;

const options = (): CookieOptions => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "Strict",
  path: "/",
});

export const wantsCookieSession = (c: Context): boolean => c.req.header("x-tapiz-session") === "cookie";

/** The custom header already forces a preflight; this is the second lock on the same door. */
export function hasTrustedOrigin(c: Context): boolean {
  const origin = c.req.header("origin");
  return !origin || resolveAllowedOrigins().includes(origin);
}

export const readSessionCookie = (c: Context): string | undefined => getCookie(c, COOKIE);

export const clearSessionCookie = (c: Context): void => {
  deleteCookie(c, COOKIE, options());
};

/** For a cookie session the refresh token moves from the response body into the cookie. */
export function moveRefreshTokenToCookie<T extends object>(c: Context, payload: T): T {
  const { refreshToken, role } = payload as { refreshToken?: string; role?: string };
  if (!refreshToken || !wantsCookieSession(c)) return payload;
  const decoded = jwt.decode(refreshToken) as { exp?: number } | null;
  const secondsLeft = decoded?.exp ? Math.max(0, decoded.exp - Math.floor(Date.now() / 1000)) : STAFF_MAX_AGE_SECONDS;
  const staff = role === "faculty_manager" || role === "super_admin";
  setCookie(c, COOKIE, refreshToken, { ...options(), maxAge: staff ? Math.min(secondsLeft, STAFF_MAX_AGE_SECONDS) : secondsLeft });
  const rest = { ...payload } as T & { refreshToken?: string };
  delete rest.refreshToken;
  return rest;
}
