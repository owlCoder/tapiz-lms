import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { sendError } from "./errorHandler";
import { structuredError } from "../../shared/result";
import { isSessionRefreshRole, type JwtPayload, type UserRole } from "../../Domain/types";
import { tenantFromJwt, type TenantContext } from "../../Infrastructure/tenancy/tenantContext";
import { JWT_SECRET } from "../../shared/config";
import { DevHintByMessageCode, MessageCode } from "../../shared/errorCode";
import type { StructuredError } from "../../shared/result";
import { isSessionFamilyAccessRevoked } from "../../Application/services/auth/token/sessionFamilyAccess";

/**
 * A 401 that carries a stable, locale-agnostic `code` as its `cause` so the
 * error handler emits `{ code, message }` (the rest of the API contract)
 * instead of raw English prose. Clients localize on `code`; `message` stays an
 * English dev hint for logs/Swagger.
 */
function unauthorized(code: MessageCode): HTTPException {
  const cause: StructuredError = { code, message: DevHintByMessageCode[code] };
  return new HTTPException(401, { message: DevHintByMessageCode[code], cause });
}

// Minimal shape we rely on downstream (c.get("user").sub / .role). A token can carry a valid
// signature but a malformed payload (e.g. issued by an older schema); validate before trusting it
// so failures surface as a clean 401 instead of a later "Cannot read property of undefined".
// `temp: true` marks the short-lived token issued during admin 2FA enrollment. It grants access
// ONLY to the TOTP setup routes (which check the flag explicitly); it must never be accepted as a
// full session token, or an admin could skip mandatory TOTP enrollment. Reject it here.
const jwtPayloadShape = z.object({
  sub: z.number(),
  role: z.enum(["student", "assistant", "faculty_manager", "super_admin"]),
  temp: z.literal(true).optional(),
  tokenUse: z.string().optional(),
  sessionFamilyId: z.string().uuid().optional(),
}).refine((p) => p.temp !== true && p.tokenUse !== "refresh", { message: "non-access token not allowed" });

// Extend Hono's context variable map so user + tenant are typed throughout the app
declare module "hono" {
  interface ContextVariableMap {
    user: JwtPayload;
    tenant: TenantContext;
  }
}

/**
 * The one definition of "this Bearer token identifies a live session": signature, access-token
 * shape and session revocation. Returns null when any check fails, so `authenticate` and
 * `optionalAuthenticate` cannot drift apart again (the optional variant once skipped revocation,
 * letting a signed-out session keep its privileges on registration).
 */
async function resolveAccessToken(token: string): Promise<JwtPayload | null> {
  let payload: JwtPayload;
  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    if (!jwtPayloadShape.safeParse(decoded).success) return null;
    payload = decoded as unknown as JwtPayload;
  } catch {
    return null;
  }
  if (isSessionRefreshRole(payload.role) && payload.sessionFamilyId && await isSessionFamilyAccessRevoked(payload.sub, payload.role, payload.sessionFamilyId)) {
    return null;
  }
  return payload;
}

export const authenticate = createMiddleware(async (c, next) => {
  const header = c.req.header("authorization");
  if (!header?.startsWith("Bearer ")) {
    throw unauthorized("SESSION_EXPIRED");
  }
  const payload = await resolveAccessToken(header.slice(7));
  if (!payload) throw unauthorized("SESSION_EXPIRED");
  c.set("user", payload);
  c.set("tenant", tenantFromJwt(payload));
  await next();
});

// Like `authenticate`, but never rejects: if a valid Bearer token is present it sets
// `user`, otherwise it proceeds anonymously. For endpoints that are public but grant
// extra capabilities to authenticated privileged callers (e.g. self-registration that
// also serves admin-created students).
export const optionalAuthenticate = createMiddleware(async (c, next) => {
  const header = c.req.header("authorization");
  if (header?.startsWith("Bearer ")) {
    // An invalid, malformed or revoked token falls through as an anonymous request.
    const payload = await resolveAccessToken(header.slice(7));
    if (payload) {
      c.set("user", payload);
      c.set("tenant", tenantFromJwt(payload));
    }
  }
  await next();
});

export const authorize = (...roles: UserRole[]) =>
  createMiddleware(async (c, next) => {
    const user = c.get("user");
    if (!user || !roles.includes(user.role)) {
      throw new HTTPException(403, { message: "Access forbidden" });
    }
    await next();
  });

/** Gate on a required header's presence (and optional exact value). Used by `ContractSecurity { type: "requiredHeader" }`. */
export const requireHeader = (name: string, value?: string) =>
  createMiddleware(async (c, next) => {
    const actual = c.req.header(name);
    if (actual === undefined || (value !== undefined && actual !== value)) {
      throw new HTTPException(403, { message: `Missing or invalid header: ${name}` });
    }
    await next();
  });

/**
 * Gate on the presence/format of an HTTP Basic Authorization header (RFC 6749 §2.3.1
 * client auth). Only validates that the header is well-formed; the handler/service owns
 * credential validation (e.g. OAuth `clientId`/`clientSecret` lookup).
 */
export const requireBasicAuthHeader = createMiddleware(async (c, next) => {
  const header = c.req.header("authorization");
  if (!header?.startsWith("Basic ")) {
    throw new HTTPException(401, { message: "Basic auth required" });
  }
  await next();
});

/** Where a super admin says which faculty a faculty-scoped request is about. */
export const ACTING_FACULTY_HEADER = "x-tapiz-faculty";

type FacultyLookup = (id: number) => Promise<{ id: number; universityId: number } | null>;
let findActingFaculty: FacultyLookup | null = null;
export const setActingFacultyLookup = (lookup: FacultyLookup): void => {
  findActingFaculty = lookup;
};

/**
 * A super admin works inside one faculty at a time, so the faculty's own screens and rules serve
 * both roles. A faculty manager keeps the faculty in their token, whatever the request says.
 */
export const actingFaculty = createMiddleware(async (c, next) => {
  const user = c.get("user");
  if (user?.role === "super_admin") {
    const id = Number(c.req.header(ACTING_FACULTY_HEADER));
    const faculty = Number.isInteger(id) && id > 0 ? await findActingFaculty?.(id) : null;
    if (!faculty) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const scoped = { ...user, facultyId: faculty.id, universityId: faculty.universityId };
    c.set("user", scoped);
    c.set("tenant", tenantFromJwt(scoped));
  }
  await next();
});
