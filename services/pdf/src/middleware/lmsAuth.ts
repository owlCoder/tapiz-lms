/**
 * Auth for the generating routes. Two callers are accepted:
 *
 *  - apps/api (server-to-server) with `x-api-secret` = PDF_SERVICE_SECRET;
 *  - the LMS web app (browser) with the signed-in user's LMS access token, verified locally with
 *    the shared HS256 secret PDF_LMS_JWT_SECRET (= apps/api's JWT_SECRET). Same trust model as
 *    storage/src/middleware/adminAuth.ts.
 *
 * `PDF_AUTH_MODE=report` is for the rollout only: a request that would be rejected is logged and
 * let through, so the service can be deployed before every caller sends a token. Any other value,
 * including an unset variable, enforces.
 *
 * excel/src/middleware/lmsAuth.ts is the sibling of this file (each service deploys from its own
 * folder, so they cannot share a module).
 */
import { timingSafeEqual } from "node:crypto";
import type { Context, MiddlewareHandler } from "hono";
import jwt from "jsonwebtoken";

export type LmsRole = "student" | "assistant" | "faculty_manager" | "super_admin";

export const STAFF_ROLES: readonly LmsRole[] = ["assistant", "faculty_manager", "super_admin"];
const ALL_ROLES: readonly string[] = ["student", ...STAFF_ROLES];

export interface LmsUser {
  id: number;
  role: LmsRole;
  firstName: string;
  lastName: string;
}

declare module "hono" {
  interface ContextVariableMap {
    lmsUser: LmsUser | undefined;
  }
}

function sameSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Accepts only what apps/api's `authenticate` accepts as a session: numeric `sub`, a known role,
 * not the 2FA-enrollment `temp` token and not a refresh token. OAuth, student-QR and service
 * tokens are signed with the same secret and fail these checks.
 */
export function verifyLmsToken(token: string, secret: string): LmsUser | null {
  let payload: string | jwt.JwtPayload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  if (typeof payload === "string") return null;
  const claims = payload as Record<string, unknown>;
  const { sub, role, exp, temp, tokenUse, firstName, lastName } = claims;
  if (typeof sub !== "number" || typeof exp !== "number") return null;
  if (typeof role !== "string" || !ALL_ROLES.includes(role)) return null;
  if (temp === true || tokenUse === "refresh") return null;
  return {
    id: sub,
    role: role as LmsRole,
    firstName: typeof firstName === "string" ? firstName : "",
    lastName: typeof lastName === "string" ? lastName : "",
  };
}

type Rejection = { status: 401 | 403; reason: string };

function authorize(c: Context, roles: readonly LmsRole[]): Rejection | null {
  const serviceSecret = process.env.PDF_SERVICE_SECRET;
  const providedSecret = c.req.header("x-api-secret");
  if (serviceSecret && providedSecret && sameSecret(providedSecret, serviceSecret)) return null;

  const header = c.req.header("authorization");
  if (!header?.startsWith("Bearer ")) return { status: 401, reason: "no bearer token" };

  const jwtSecret = process.env.PDF_LMS_JWT_SECRET;
  if (!jwtSecret) return { status: 401, reason: "PDF_LMS_JWT_SECRET is not set" };

  const user = verifyLmsToken(header.slice("Bearer ".length), jwtSecret);
  if (!user) return { status: 401, reason: "invalid or expired token" };
  if (!roles.includes(user.role)) return { status: 403, reason: `role ${user.role} not allowed` };

  c.set("lmsUser", user);
  return null;
}

export function requireLmsUser(roles: readonly LmsRole[]): MiddlewareHandler {
  return async (c, next) => {
    const rejection = authorize(c, roles);
    if (rejection) {
      const summary = `${rejection.status} ${c.req.path}: ${rejection.reason}`;
      if (process.env.PDF_AUTH_MODE !== "report") {
        if (rejection.reason.endsWith("is not set")) console.error(`[pdf-auth] ${summary}`);
        return c.json({ error: rejection.status === 403 ? "Forbidden" : "Unauthorized" }, rejection.status);
      }
      console.warn(`[pdf-auth] report mode, would reject ${summary}`);
    }
    await next();
  };
}
