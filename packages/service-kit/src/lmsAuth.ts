/**
 * LMS sign-in check for the routes that generate documents. The browser sends the signed-in user's
 * LMS access token, verified locally with the shared HS256 secret; a service may also accept
 * apps/api with `x-api-secret`. Same trust model as services/storage/src/middleware/adminAuth.ts.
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

export interface LmsAuthOptions {
  /** Name of the variable holding the HS256 secret, equal to apps/api's JWT_SECRET. */
  jwtSecretEnv: string;
  /** Name of the rollout switch: the value "report" logs a rejection and lets it through. */
  authModeEnv: string;
  /** Set when apps/api may also call these routes with `x-api-secret`: the variable holding it. */
  serviceSecretEnv?: string;
  /** Prefix of the log lines, e.g. "pdf-auth". */
  logTag: string;
}

/** Variables are read on every request, so a changed value needs no restart. */
export function createLmsAuth(options: LmsAuthOptions): (roles: readonly LmsRole[]) => MiddlewareHandler {
  const { jwtSecretEnv, authModeEnv, serviceSecretEnv, logTag } = options;

  function authorize(c: Context, roles: readonly LmsRole[]): Rejection | null {
    if (serviceSecretEnv) {
      const serviceSecret = process.env[serviceSecretEnv];
      const providedSecret = c.req.header("x-api-secret");
      if (serviceSecret && providedSecret && sameSecret(providedSecret, serviceSecret)) return null;
    }

    const header = c.req.header("authorization");
    if (!header?.startsWith("Bearer ")) return { status: 401, reason: "no bearer token" };

    const jwtSecret = process.env[jwtSecretEnv];
    if (!jwtSecret) return { status: 401, reason: `${jwtSecretEnv} is not set` };

    const user = verifyLmsToken(header.slice("Bearer ".length), jwtSecret);
    if (!user) return { status: 401, reason: "invalid or expired token" };
    if (!roles.includes(user.role)) return { status: 403, reason: `role ${user.role} not allowed` };

    c.set("lmsUser", user);
    return null;
  }

  return (roles) => async (c, next) => {
    const rejection = authorize(c, roles);
    if (rejection) {
      const summary = `${rejection.status} ${c.req.path}: ${rejection.reason}`;
      if (process.env[authModeEnv] !== "report") {
        if (rejection.reason.endsWith("is not set")) console.error(`[${logTag}] ${summary}`);
        return c.json({ error: rejection.status === 403 ? "Forbidden" : "Unauthorized" }, rejection.status);
      }
      console.warn(`[${logTag}] report mode, would reject ${summary}`);
    }
    await next();
  };
}
