import { Hono, type Context } from "hono";
import type { IAuthService } from "../../../Domain/services/auth/IAuthService";
import type { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import { authenticate } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams } from "../../middleware/validate";
import {
  totpConfirmSchema, qrTokenSchema, qrPollTokenParamSchema,
} from "../../schemas/auth/authSchemas";
import jwt from "jsonwebtoken";
import { JWT_SECRET, JWT_EXPIRY } from "../../../shared/config";
import { randomUUID } from "crypto";
import type Redis from "ioredis";
import { getReadyValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import { cacheKey } from "../../../shared/cacheKey";
import type { AuthPayload } from "../../../Domain/types";
import { setTokenResponseNoStore } from "./tokenResponseHeaders";
import { clientName } from "./clientName";
import { hasTrustedOrigin, moveRefreshTokenToCookie, wantsCookieSession } from "./sessionCookie";
import type { LoginResult } from "../../../Domain/dto/auth/LoginResult";

const QR_TTL = 120;
const qrKey = (token: string) => cacheKey("qr", token);
const QR_POLL_POP_SCRIPT = `
local val = redis.call('GET', KEYS[1])
if not val then return nil end
if string.sub(val, 1, 10) == "confirmed:" then
  redis.call('DEL', KEYS[1])
end
return val
`;

const QR_STORE_RETRY_DELAYS_MS = [250, 750];

/**
 * QR state lives only in Valkey (no DB fallback), so a command rejected while a cold or recycled
 * instance is still (re)connecting surfaced as a failed generate, which the desktop showed as an
 * expired code until the user clicked regenerate two or three times. Wait for the connection and
 * retry briefly instead. Only for commands that are safe to repeat.
 */
async function withQrStore<T>(run: (redis: Redis) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await run(await getReadyValkeyClient());
    } catch (err) {
      const delay = QR_STORE_RETRY_DELAYS_MS[attempt];
      if (delay === undefined) throw err;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

function verifyAuthPayload(token: string): AuthPayload {
  const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
  if (typeof payload === "string") throw new Error("Invalid payload");
  return payload as unknown as AuthPayload;
}

export function createAuthTotpRouter(authService: IAuthService, twoFactorService?: ITwoFactorService): Hono {
  const r = new Hono();

  /** The web app gets the same cookie session here as after a password sign-in. */
  async function signedIn(c: Context, result: LoginResult): Promise<LoginResult> {
    if (!wantsCookieSession(c) || !hasTrustedOrigin(c)) return result;
    const opened = await authService.openWebSession(result, clientName(c));
    return opened.ok ? moveRefreshTokenToCookie(c, opened.value) : result;
  }

  // TOTP setup — step 1
  r.post("/2fa/totp/init", authenticate, async (c) => {
    const user = c.get("user");
    if (user.role !== "assistant" && user.role !== "student") return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
    const result = await authService.initTotpSetup(user.sub, user.role);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // TOTP setup — step 2
  r.post("/2fa/totp/confirm", authenticate, async (c) => {
    const { totpCode } = await parseBody(c, totpConfirmSchema);
    const user = c.get("user");
    if (user.role !== "assistant" && user.role !== "student") return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
    const result = await authService.confirmTotpSetup(user.sub, user.role, totpCode);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ recoveryCodes: result.value, message: "TOTP autentifikacija je aktivirana" });
  });

  // Admin TOTP setup — step 1
  r.post("/admin/totp/init", async (c) => {
    if (!twoFactorService) return sendError(c, structuredError(MessageCode.SERVICE_UNAVAILABLE), 503);
    const authHeader = c.req.header("authorization");
    if (!authHeader?.startsWith("Bearer ")) return sendError(c, structuredError(MessageCode.TOKEN_REQUIRED), 401);
    let payload: AuthPayload;
    try { payload = verifyAuthPayload(authHeader.slice(7)); } catch {
      return sendError(c, structuredError(MessageCode.INVALID_TOKEN), 401);
    }
    if (!payload.temp || (payload.role !== "super_admin" && payload.role !== "faculty_manager")) {
      return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
    }
    const result = await authService.initAdminTotpSetup(payload.sub, payload.role);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // Admin TOTP setup — step 2
  r.post("/admin/totp/confirm", async (c) => {
    if (!twoFactorService) return sendError(c, structuredError(MessageCode.SERVICE_UNAVAILABLE), 503);
    const authHeader = c.req.header("authorization");
    if (!authHeader?.startsWith("Bearer ")) return sendError(c, structuredError(MessageCode.TOKEN_REQUIRED), 401);
    let payload: AuthPayload;
    try { payload = verifyAuthPayload(authHeader.slice(7)); } catch {
      return sendError(c, structuredError(MessageCode.INVALID_TOKEN), 401);
    }
    if (!payload.temp || (payload.role !== "super_admin" && payload.role !== "faculty_manager")) {
      return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
    }
    const { totpCode } = await parseBody(c, totpConfirmSchema);
    const result = await authService.confirmAdminTotpSetup(payload.sub, payload.role, totpCode);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const { token, role, firstName, lastName, recoveryCodes } = result.value;
    const session = await signedIn(c, { token, role, firstName, lastName });
    setTokenResponseNoStore(c);
    return c.json({ ...session, recoveryCodes });
  });

  // QR login — generate token (desktop)
  r.post("/qr/generate", async (c) => {
    const token = randomUUID();
    await withQrStore((redis) => redis.setex(qrKey(token), QR_TTL, "pending"));
    return c.json({ token, expiresIn: QR_TTL });
  });

  // QR login — confirm (mobile, must be authenticated)
  r.post("/qr/confirm", authenticate, async (c) => {
    if (c.req.header("x-tapiz-client") !== "qr-confirm") return sendError(c, structuredError(MessageCode.INVALID_REQUEST), 403);
    const { token } = await parseBody(c, qrTokenSchema);
    const val = await withQrStore((redis) => redis.get(qrKey(token)));
    if (!val) return sendError(c, structuredError(MessageCode.QR_CODE_NOT_FOUND), 404);
    if (val !== "pending") return sendError(c, structuredError(MessageCode.QR_CODE_ALREADY_USED), 409);

    const user = c.get("user") as AuthPayload;
    const confirmPayload = {
      sub: user.sub, email: user.email, role: user.role,
      firstName: user.firstName, lastName: user.lastName,
      plan: "institution",
      universityId: user.universityId ?? null, universityShortName: user.universityShortName ?? null, universityName: user.universityName ?? null,
      facultyId: user.facultyId ?? null, facultyShortName: user.facultyShortName ?? null, facultyName: user.facultyName ?? null,
      departmentId: user.departmentId ?? null, chairId: user.chairId ?? null,
      // Without it the token could not be revoked. A browser gets a session of its own instead.
      ...(user.sessionFamilyId ? { sessionFamilyId: user.sessionFamilyId } : {}),
    };
    const desktopToken = jwt.sign(confirmPayload, JWT_SECRET, { expiresIn: JWT_EXPIRY as jwt.SignOptions["expiresIn"] });
    await withQrStore((redis) => redis.setex(qrKey(token), 60, `confirmed:${desktopToken}`));
    return c.json({ ok: true });
  });

  // QR login — polling (desktop)
  r.get("/qr/poll/:token", async (c) => {
    const { token } = parseParams(c, qrPollTokenParamSchema);
    // Not retried: the script deletes a confirmed entry, so repeating a call whose reply was lost
    // would read "expired". The desktop polls again in two seconds anyway.
    const redis = await getReadyValkeyClient();
    const val = await redis.eval(QR_POLL_POP_SCRIPT, 1, qrKey(token)) as string | null;
    if (!val) return c.json({ status: "expired" });
    if (val === "pending") return c.json({ status: "pending" });
    const jwtToken = val.slice("confirmed:".length);
    let payload: AuthPayload;
    try { payload = verifyAuthPayload(jwtToken); } catch { return c.json({ status: "expired" }); }
    const session = await signedIn(c, { token: jwtToken, role: payload.role, firstName: payload.firstName, lastName: payload.lastName });
    setTokenResponseNoStore(c);
    return c.json({ status: "confirmed", ...session });
  });

  return r;
}
