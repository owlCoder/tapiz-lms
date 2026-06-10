import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import jwt from "jsonwebtoken";
import { z } from "zod";
import type { JwtPayload, UserRole } from "../../Domain/types";
import { JWT_SECRET } from "../../shared/config";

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
}).refine((p) => p.temp !== true, { message: "temp token not allowed" });

// Extend Hono's context variable map so user is typed throughout the app
declare module "hono" {
  interface ContextVariableMap {
    user: JwtPayload;
  }
}

export const authenticate = createMiddleware(async (c, next) => {
  const header = c.req.header("authorization");
  if (!header?.startsWith("Bearer ")) {
    throw new HTTPException(401, { message: "No token provided" });
  }
  const token = header.slice(7);
  let payload: JwtPayload;
  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    if (!jwtPayloadShape.safeParse(decoded).success) {
      throw new Error("malformed payload");
    }
    payload = decoded as unknown as JwtPayload;
  } catch {
    throw new HTTPException(401, { message: "Invalid or expired token" });
  }
  c.set("user", payload);
  await next();
});

// Like `authenticate`, but never rejects: if a valid Bearer token is present it sets
// `user`, otherwise it proceeds anonymously. For endpoints that are public but grant
// extra capabilities to authenticated privileged callers (e.g. self-registration that
// also serves admin-created students).
export const optionalAuthenticate = createMiddleware(async (c, next) => {
  const header = c.req.header("authorization");
  if (header?.startsWith("Bearer ")) {
    try {
      const decoded = jwt.verify(header.slice(7), JWT_SECRET, { algorithms: ["HS256"] });
      if (jwtPayloadShape.safeParse(decoded).success) {
        c.set("user", decoded as unknown as JwtPayload);
      }
    } catch {
      // Ignore — fall through as an anonymous request.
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
