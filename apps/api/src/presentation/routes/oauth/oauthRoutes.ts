import { Hono } from "hono";
import { oauthTokenBodySchema } from "../../schemas/oauth/oauthSchemas";
import type { IOAuthProfileRepository } from "../../../Domain/repositories/oauth/IOAuthProfileRepository";
import type { IOAuthGrantRepository } from "../../../Domain/repositories/oauth/IOAuthGrantRepository";
import { OAuthApplicationService, type OAuthFlowFailure } from "../../../Application/services/oauth/OAuthApplicationService";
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

function oauthError(status: 400 | 401, error: string, description: string) {
  return { status, body: { error, error_description: description } } as const;
}

function oauthFailure(reason: OAuthFlowFailure, invalidClientStatus: 400 | 401 = 401) {
  const details: Record<OAuthFlowFailure, { status: 400 | 401; error: string; description: string }> = {
    invalid_client: { status: invalidClientStatus, error: "invalid_client", description: "Neispravni kredencijali klijenta" },
    invalid_request: { status: 400, error: "invalid_request", description: "redirect_uri nije na listi dozvoljenih" },
    access_denied: { status: 400, error: "access_denied", description: "Nalog je deaktiviran" },
    temporarily_unavailable: { status: 400, error: "temporarily_unavailable", description: "OAuth storage is temporarily unavailable" },
    invalid_grant: { status: 400, error: "invalid_grant", description: "Code is invalid, consumed, or failed PKCE verification" },
    invalid_token: { status: 401, error: "invalid_token", description: "Invalid or expired access token" },
  };
  const detail = details[reason];
  return oauthError(detail.status, detail.error, detail.description);
}

/** Basic auth per RFC 6749 §2.3.1. */
function parseBasicAuth(header: string | undefined): { clientId: string; clientSecret: string } | null {
  if (!header?.startsWith("Basic ")) return null;
  try {
    const [id, ...rest] = Buffer.from(header.slice(6), "base64").toString("utf8").split(":");
    return { clientId: decodeURIComponent(id), clientSecret: decodeURIComponent(rest.join(":")) };
  } catch {
    return null;
  }
}

export function createOAuthRouter(
  applicationServiceOrProfileRepo: OAuthApplicationService | IOAuthProfileRepository,
  grantRepo?: IOAuthGrantRepository,
): Hono {
  // The repository overload keeps direct route tests/source consumers compatible while the
  // application composition root injects the orchestration collaborator explicitly.
  const applicationService = applicationServiceOrProfileRepo instanceof OAuthApplicationService
    ? applicationServiceOrProfileRepo
    : new OAuthApplicationService(applicationServiceOrProfileRepo, grantRepo as IOAuthGrantRepository);
  const router = new Hono();

  mountContractRouter(router, oauthContractManifest, {
    oauthAuthorize: async (c, { body }) => {
      const result = await applicationService.authorize(c.get("user"), body);
      if (!result.ok) {
        const e = oauthFailure(result.reason, 400);
        return respond(c, oauthAuthorizeContract, e.status, e.body);
      }
      return respond(c, oauthAuthorizeContract, 200, result.value);
    },

    oauthToken: async (c) => {
      const contentType = c.req.header("content-type") ?? "";
      const raw: Record<string, unknown> = contentType.includes("application/json")
        ? await c.req.json<Record<string, unknown>>().catch(() => ({}))
        : await c.req.parseBody().catch(() => ({}));
      const basic = parseBasicAuth(c.req.header("authorization"));
      if (basic) {
        raw.client_id ??= basic.clientId;
        raw.client_secret ??= basic.clientSecret;
      }

      const parsed = oauthTokenBodySchema.safeParse(raw);
      if (!parsed.success) {
        const e = oauthError(400, "invalid_request", parsed.error.issues[0]?.message ?? "Invalid request");
        return respond(c, oauthTokenContract, e.status, e.body);
      }
      const result = await applicationService.issueToken({
        ...parsed.data,
        client_secret: basic?.clientSecret ?? parsed.data.client_secret,
      });
      if (!result.ok) {
        const e = oauthFailure(result.reason);
        if (result.reason === "invalid_client") c.header("WWW-Authenticate", "Basic");
        return respond(c, oauthTokenContract, e.status, e.body);
      }
      c.header("Cache-Control", "no-store");
      c.header("Pragma", "no-cache");
      return respond(c, oauthTokenContract, 200, result.value);
    },

    oauthUserinfo: async (c) => {
      const header = c.req.header("authorization");
      const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
      const result = await applicationService.userInfo(token);
      if (!result.ok) {
        const e = oauthError(401, "invalid_token", "Invalid or expired access token");
        c.header("WWW-Authenticate", "Bearer");
        return respond(c, oauthUserinfoContract, 401, e.body);
      }
      return respond(c, oauthUserinfoContract, 200, result.value);
    },

    oauthConnectionList: async (c) => {
      const result = await applicationService.listConnections(c.get("user"));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, oauthConnectionListContract, 200, result.value.map((grant) => ({
        id: grant.id,
        clientId: grant.clientId,
        createdAt: grant.createdAt.toISOString(),
        lastUsedAt: grant.lastUsedAt.toISOString(),
      })));
    },

    oauthConnectionRevoke: async (c, { params }) => {
      const result = await applicationService.revokeConnection(params.id, c.get("user"));
      if (!result.ok) {
        if (result.reason === "invalid_token") return sendError(c, structuredError(MessageCode.OAUTH_CONNECTION_NOT_FOUND), 404);
        return sendError(c, structuredError(MessageCode.INTERNAL_ERROR), 500);
      }
      return respond(c, oauthConnectionRevokeContract, 200, { ok: true });
    },
  });

  return router;
}
