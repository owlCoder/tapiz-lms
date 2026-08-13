import { Hono } from "hono";
import { oauthTokenBodySchema } from "../../schemas/oauth/oauthSchemas";
import type { IOAuthProfileRepository } from "../../../Domain/repositories/oauth/IOAuthProfileRepository";
import type { IOAuthGrantRepository } from "../../../Domain/repositories/oauth/IOAuthGrantRepository";
import {
  ACCESS_TOKEN_EXPIRES_IN,
  blockGrant,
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
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import {
  oauthAuthorizeContract,
  oauthConnectionListContract,
  oauthConnectionRevokeContract,
  oauthContractManifest,
  oauthTokenContract,
  oauthUserinfoContract,
} from "../../contracts/oauth/oauthContracts";

// RFC 6749 error shape — consumed by Auth.js (oauth4webapi), not by our UI,
// so errors here use the spec format instead of the app-wide sendError shape.
function oauthError(status: 400 | 401, error: string, description: string) {
  return { status, body: { error, error_description: description } } as const;
}

function oauthTemporaryUnavailable() {
  return oauthError(400, "temporarily_unavailable", "OAuth skladište trenutno nije dostupno");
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

export function createOAuthRouter(profileRepo: IOAuthProfileRepository, grantRepo: IOAuthGrantRepository): Hono {
  const router = new Hono();

  mountContractRouter(router, oauthContractManifest, {
    // ── Authorize ────────────────────────────────────────────────────────────
    // Called by the LMS UI consent screen (Bearer session) — the UI owns the
    // browser redirect back to redirect_uri?code=...&state=....
    oauthAuthorize: async (c, { body }) => {
      const client = findClient(body.client_id);
      if (!client) {
        const e = oauthError(400, "invalid_client", "Nepoznat client_id");
        return respond(c, oauthAuthorizeContract, e.status, e.body);
      }
      if (!isAllowedRedirectUri(client, body.redirect_uri)) {
        const e = oauthError(400, "invalid_request", "redirect_uri nije na listi dozvoljenih");
        return respond(c, oauthAuthorizeContract, e.status, e.body);
      }

      const user = c.get("user");
      if (!(await isUserActive(profileRepo, user.role, user.sub))) {
        const e = oauthError(400, "access_denied", "Nalog je deaktiviran");
        return respond(c, oauthAuthorizeContract, e.status, e.body);
      }

      let code: string;
      try {
        code = await createAuthorizationCode({
          userId:        user.sub,
          role:          user.role,
          clientId:      client.client_id,
          redirectUri:   body.redirect_uri,
          codeChallenge: body.code_challenge,
        });
      } catch {
        const e = oauthTemporaryUnavailable();
        return respond(c, oauthAuthorizeContract, e.status, e.body);
      }

      return respond(c, oauthAuthorizeContract, 200, { code, state: body.state ?? null });
    },

    // ── Token ────────────────────────────────────────────────────────────────
    // Server-to-server (Boards backend). Accepts form-urlencoded (Auth.js
    // default) or JSON; client auth via Basic header or body client_secret.
    oauthToken: async (c) => {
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
        return respond(c, oauthTokenContract, e.status, e.body);
      }
      const body = parsed.data;
      const clientSecret = basic?.clientSecret ?? body.client_secret;

      const client = findClient(body.client_id);
      if (!client || !clientSecret || !verifyClientSecret(client, clientSecret)) {
        const e = oauthError(401, "invalid_client", "Neispravni kredencijali klijenta");
        c.header("WWW-Authenticate", "Basic");
        return respond(c, oauthTokenContract, e.status, e.body);
      }

      // Single-use: the code is atomically deleted on first read, so a replay
      // (or a wrong verifier after consumption) always lands here.
      let codePayload;
      try {
        codePayload = await consumeAuthorizationCode(body.code);
      } catch {
        const e = oauthTemporaryUnavailable();
        return respond(c, oauthTokenContract, e.status, e.body);
      }
      if (
        !codePayload ||
        codePayload.clientId !== client.client_id ||
        codePayload.redirectUri !== body.redirect_uri ||
        !verifyPkce(body.code_verifier, codePayload.codeChallenge)
      ) {
        const e = oauthError(400, "invalid_grant", "Code je nevažeći, iskorišćen ili PKCE provera nije prošla");
        return respond(c, oauthTokenContract, e.status, e.body);
      }

      const grant = await grantRepo.upsertActive(codePayload.userId, codePayload.role, client.client_id);
      if (!grant.ok) {
        const e = oauthTemporaryUnavailable();
        return respond(c, oauthTokenContract, e.status, e.body);
      }
      const accessToken = issueAccessToken(codePayload.userId, codePayload.role, client.client_id, grant.value.id);
      c.header("Cache-Control", "no-store");
      c.header("Pragma", "no-cache");
      return respond(c, oauthTokenContract, 200, {
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: ACCESS_TOKEN_EXPIRES_IN,
        scope: "profile",
      });
    },

    // ── Userinfo ─────────────────────────────────────────────────────────────
    oauthUserinfo: async (c) => {
      const header = c.req.header("authorization");
      const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
      const verified = token ? await verifyAccessToken(token, loadClients().map(cl => cl.client_id)) : null;
      if (!verified) {
        const e = oauthError(401, "invalid_token", "Neispravan ili istekao access token");
        c.header("WWW-Authenticate", "Bearer");
        return respond(c, oauthUserinfoContract, 401, e.body);
      }

      const info = await getUserInfo(profileRepo, verified.role, verified.userId);
      if (!info) {
        const e = oauthError(401, "invalid_token", "Nalog ne postoji ili je deaktiviran");
        c.header("WWW-Authenticate", "Bearer");
        return respond(c, oauthUserinfoContract, 401, e.body);
      }
      return respond(c, oauthUserinfoContract, 200, info);
    },

    // ── Connected apps (end-user Settings UI) ─────────────────────────────────
    oauthConnectionList: async (c) => {
      const user = c.get("user");
      const result = await grantRepo.listActive(user.sub, user.role);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, oauthConnectionListContract, 200, result.value.map((g) => ({
        id: g.id,
        clientId: g.clientId,
        createdAt: g.createdAt.toISOString(),
        lastUsedAt: g.lastUsedAt.toISOString(),
      })));
    },

    oauthConnectionRevoke: async (c, { params }) => {
      const user = c.get("user");
      const result = await grantRepo.revoke(params.id, user.sub, user.role);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.OAUTH_CONNECTION_NOT_FOUND), 404);
      await blockGrant(params.id);
      return respond(c, oauthConnectionRevokeContract, 200, { ok: true });
    },
  });

  return router;
}
