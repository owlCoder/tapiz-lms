import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import jwt from "jsonwebtoken";
import type { JwtPayload, UserRole } from "../../Domain/types";
import { JWT_SECRET } from "../../shared/config";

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
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as unknown as JwtPayload;
    c.set("user", payload);
    await next();
  } catch {
    throw new HTTPException(401, { message: "Invalid or expired token" });
  }
});

export const authorize = (...roles: UserRole[]) =>
  createMiddleware(async (c, next) => {
    const user = c.get("user");
    if (!user || !roles.includes(user.role)) {
      throw new HTTPException(403, { message: "Access forbidden" });
    }
    await next();
  });
