import { Hono } from "hono";
import { authenticate } from "../../middleware/auth";
import { parseBody } from "../../middleware/validate";
import { oauthAuthorizeBodySchema, oauthTokenBodySchema } from "../../schemas/oauth/oauthSchemas";
import type { IOAuthProfileRepository } from "../../../Domain/repositories/oauth/IOAuthProfileRepository";
import {
  ACCESS_TOKEN_EXPIRES_IN,
  consumeAuthorizationCode,
  createAuthorizationCode,
  findClient,
  getUserInfo,
  isAllowedRedirectUri,
  isUserActive,
  issueAccessToken,
  loadClients,
  verifyAccessToken,
  verifyClientSecret,
  verifyPkce,
} from "../../../Application/services/oauth/OAuthService";

// RFC 6749 error shape — consumed by Auth.js (oauth4webapi), not by our UI,
// so errors here use the spec format instead of the app-wide sendError shape.
function oauthError(status: 400 | 401, error: string, description: string) {
  return { status, body: { error, error_description: description } } as const;
}

/** Basic auth per RFC 6749 §2.3.1 (credentials are form-urlencoded inside base64). */
function parseBasicAuth(header: string | undefined): { clientId: string; clientSecret: string } | null {
  if (!header?.startsWith("Basic ")) return null;
  try {
    const [id, ...rest] = Buffer.from(header.slice(6), "base64").toString("utf8").split(":");
    return { clientId: decodeURIComponent(id), clientSecret: decodeURIComponent(rest.join(":")) };
  } catch {
    return null;
  }
}

export function createOAuthRouter(profileRepo: IOAuthProfileRepository): Hono {
  const router = new Hono();

  // ── Authorize ────────────────────────────────────────────────────────────
  // Called by the LMS UI consent screen (Bearer session) — the UI owns the
  // browser redirect back to redirect_uri?code=...&state=....
  router.post("/authorize", authenticate, async (c) => {
    const body = await parseBody(c, oauthAuthorizeBodySchema);

    const client = findClient(body.client_id);
    if (!client) {
      const e = oauthError(400, "invalid_client", "Nepoznat client_id");
      return c.json(e.body, e.status);
    }
    if (!isAllowedRedirectUri(client, body.redirect_uri)) {
      const e = oauthError(400, "invalid_request", "redirect_uri nije na listi dozvoljenih");
      return c.json(e.body, e.status);
    }

    const user = c.get("user");
    if (!(await isUserActive(profileRepo, user.role, user.sub))) {
      const e = oauthError(400, "access_denied", "Nalog je deaktiviran");
      return c.json(e.body, e.status);
    }

    const code = await createAuthorizationCode({
      userId:        user.sub,
      role:          user.role,
      clientId:      client.client_id,
      redirectUri:   body.redirect_uri,
      codeChallenge: body.code_challenge,
    });

    return c.json({ code, state: body.state ?? null });
  });

  // ── Token ────────────────────────────────────────────────────────────────
  // Server-to-server (Boards backend). Accepts form-urlencoded (Auth.js
  // default) or JSON; client auth via Basic header or body client_secret.
  router.post("/token", async (c) => {
    const contentType = c.req.header("content-type") ?? "";
    const raw: Record<string, unknown> = contentType.includes("application/json")
      ? await c.req.json().catch(() => ({}))
      : await c.req.parseBody().catch(() => ({}));

    const basic = parseBasicAuth(c.req.header("authorization"));
    if (basic) {
      raw.client_id ??= basic.clientId;
      raw.client_secret ??= basic.clientSecret;
    }

    const parsed = oauthTokenBodySchema.safeParse(raw);
    if (!parsed.success) {
      const e = oauthError(400, "invalid_request", parsed.error.issues[0]?.message ?? "Neispravan zahtev");
      return c.json(e.body, e.status);
    }
    const body = parsed.data;
    const clientSecret = basic?.clientSecret ?? body.client_secret;

    const client = findClient(body.client_id);
    if (!client || !clientSecret || !verifyClientSecret(client, clientSecret)) {
      const e = oauthError(401, "invalid_client", "Neispravni kredencijali klijenta");
      return c.json(e.body, e.status, { "WWW-Authenticate": "Basic" });
    }

    // Single-use: the code is atomically deleted on first read, so a replay
    // (or a wrong verifier after consumption) always lands here.
    const codePayload = await consumeAuthorizationCode(body.code);
    if (
      !codePayload ||
      codePayload.clientId !== client.client_id ||
      codePayload.redirectUri !== body.redirect_uri ||
      !verifyPkce(body.code_verifier, codePayload.codeChallenge)
    ) {
      const e = oauthError(400, "invalid_grant", "Code je nevažeći, iskorišćen ili PKCE provera nije prošla");
      return c.json(e.body, e.status);
    }

    const accessToken = issueAccessToken(codePayload.userId, codePayload.role, client.client_id);
    return c.json(
      { access_token: accessToken, token_type: "Bearer", expires_in: ACCESS_TOKEN_EXPIRES_IN, scope: "profile" },
      200,
      { "Cache-Control": "no-store", "Pragma": "no-cache" },
    );
  });

  // ── Userinfo ─────────────────────────────────────────────────────────────
  router.get("/userinfo", async (c) => {
    const header = c.req.header("authorization");
    const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
    const verified = token ? verifyAccessToken(token, loadClients().map(cl => cl.client_id)) : null;
    if (!verified) {
      const e = oauthError(401, "invalid_token", "Neispravan ili istekao access token");
      return c.json(e.body, e.status, { "WWW-Authenticate": "Bearer" });
    }

    const info = await getUserInfo(profileRepo, verified.role, verified.userId);
    if (!info) {
      const e = oauthError(401, "invalid_token", "Nalog ne postoji ili je deaktiviran");
      return c.json(e.body, e.status, { "WWW-Authenticate": "Bearer" });
    }
    return c.json(info);
  });

  return router;
}
