/**
 * Admin plane auth — verifies the LMS Bearer JWT locally (planstorage.md
 * section 1.2 + section 8). Requires `role=super_admin` in the verified
 * payload.
 *
 * Deviation from the original plan: section 1.2/10 called for JWKS
 * (asymmetric signature, publish the public key, zero shared secret). That
 * only works if the LMS issues these tokens with an asymmetric algorithm
 * (RS256/ES256/EdDSA). In reality `tapiz-lms/apps/api`'s session + OAuth
 * tokens (`Presentation/middleware/auth.ts`, `Application/services/oauth/
 * OAuthService.ts`) are HS256, signed with a single shared `JWT_SECRET` —
 * there is no public key to publish; a JWKS endpoint would have to leak the
 * signing secret itself. So this verifies HS256 locally with the same
 * secret, shared via env (`STORAGE_LMS_JWT_SECRET`, must equal LMS API's
 * `JWT_SECRET`) — same trust model as `STORAGE_SERVICE_SECRET` for the data
 * plane. Still zero *runtime* dependency on LMS being up (no network call
 * per request), which was the actual goal of section 1.2's "at login, never
 * per-request" rule; only the "publish a public key" mechanism changes.
 * Revisit if LMS ever moves token issuance to an asymmetric algorithm.
 *
 * Dev-only bypass: `ADMIN_AUTH_DEV_BYPASS=true` skips JWT verification
 * entirely (used only for the offline Docker Compose proof-of-work in this
 * task, see storage/CLAUDE.md verification notes). Refuses to activate if
 * `NODE_ENV=production`, and logs loudly whenever active so it can never
 * silently ship enabled.
 */
import type { Context } from "hono";
import jwt from "jsonwebtoken";

// jsonwebtoken (CommonJS) instead of jose (ESM-only) — Vercel's @vercel/node
// builder does not interop ESM-only deps under a CommonJS build, which made
// `jose` throw ERR_REQUIRE_ESM at runtime in production. jsonwebtoken is
// already the JWT library tapiz-lms/apps/api uses for signing these same
// tokens, so this also removes a second JWT library from the dependency tree.
function getSecret(): string {
  const secret = process.env.STORAGE_LMS_JWT_SECRET;
  if (!secret) throw new Error("Missing required env variable: STORAGE_LMS_JWT_SECRET");
  return secret;
}

export interface AdminPrincipal {
  sub: string;
  role: string;
}

const devBypassWarnedOnce = { warned: false };

function devBypassActive(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return process.env.ADMIN_AUTH_DEV_BYPASS === "true";
}

/**
 * Returns `null` if the caller is authorized (verified super_admin JWT, or
 * dev bypass active), otherwise returns a Response to send back (401/403).
 * Never leaks JWT verification internals to the client.
 */
export async function requireAdmin(c: Context): Promise<Response | null> {
  if (devBypassActive()) {
    if (!devBypassWarnedOnce.warned) {
      console.warn(
        "[Storage] ADMIN_AUTH_DEV_BYPASS=true — admin auth is DISABLED. " +
          "This must never be set in production (refused automatically when NODE_ENV=production).",
      );
      devBypassWarnedOnce.warned = true;
    }
    c.set("adminPrincipal", { sub: "dev-bypass", role: "super_admin" } satisfies AdminPrincipal);
    return null;
  }

  const authHeader = c.req.header("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const token = authHeader.slice("Bearer ".length);

  try {
    const payload = jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
    if (typeof payload === "string") return c.json({ error: "Unauthorized" }, 401);
    const role = typeof payload.role === "string" ? payload.role : undefined;
    if (role !== "super_admin") {
      return c.json({ error: "Forbidden" }, 403);
    }
    c.set("adminPrincipal", { sub: String(payload.sub ?? ""), role } satisfies AdminPrincipal);
    return null;
  } catch (err) {
    console.error("[Storage] Admin JWT verification failed:", err);
    return c.json({ error: "Unauthorized" }, 401);
  }
}

export const adminAuthMiddleware = async (c: Context, next: () => Promise<void>) => {
  const rejection = await requireAdmin(c);
  if (rejection) return rejection;
  await next();
};
