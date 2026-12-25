import type { UserRole } from "../../../Domain/types";
import type { IOAuthGrantRepository, OAuthGrantDto } from "../../../Domain/repositories/oauth/IOAuthGrantRepository";
import type { IOAuthProfileRepository } from "../../../Domain/repositories/oauth/IOAuthProfileRepository";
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
  type AuthorizationCodePayload,
  type OAuthUserInfo,
} from "./OAuthService";

export type OAuthFlowFailure =
  | "invalid_client"
  | "invalid_request"
  | "access_denied"
  | "temporarily_unavailable"
  | "invalid_grant"
  | "invalid_token";

export type OAuthFlowResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: OAuthFlowFailure };

export interface OAuthAuthorizeInput {
  client_id: string;
  redirect_uri: string;
  state?: string;
  code_challenge: string;
}

export interface OAuthTokenInput {
  code: string;
  code_verifier: string;
  client_id: string;
  client_secret?: string;
  redirect_uri: string;
}

export type OAuthAuthorizeResult = { code: string; state: string | null };
export type OAuthTokenResult = {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  scope: "profile";
};

export class OAuthApplicationService {
  constructor(
    private readonly profileRepo: IOAuthProfileRepository,
    private readonly grantRepo: IOAuthGrantRepository,
  ) {}

  async authorize(user: { sub: number; role: UserRole }, body: OAuthAuthorizeInput): Promise<OAuthFlowResult<OAuthAuthorizeResult>> {
    const client = findClient(body.client_id);
    if (!client) return { ok: false, reason: "invalid_client" };
    if (!isAllowedRedirectUri(client, body.redirect_uri)) return { ok: false, reason: "invalid_request" };
    if (!(await isUserActive(this.profileRepo, user.role, user.sub))) return { ok: false, reason: "access_denied" };

    try {
      const code = await createAuthorizationCode({
        userId: user.sub,
        role: user.role,
        clientId: client.client_id,
        redirectUri: body.redirect_uri,
        codeChallenge: body.code_challenge,
      });
      return { ok: true, value: { code, state: body.state ?? null } };
    } catch {
      return { ok: false, reason: "temporarily_unavailable" };
    }
  }

  async issueToken(body: OAuthTokenInput): Promise<OAuthFlowResult<OAuthTokenResult>> {
    const client = findClient(body.client_id);
    if (!client || !body.client_secret || !verifyClientSecret(client, body.client_secret)) {
      return { ok: false, reason: "invalid_client" };
    }

    let codePayload: AuthorizationCodePayload | null;
    try {
      codePayload = await consumeAuthorizationCode(body.code);
    } catch {
      return { ok: false, reason: "temporarily_unavailable" };
    }
    if (
      !codePayload ||
      codePayload.clientId !== client.client_id ||
      codePayload.redirectUri !== body.redirect_uri ||
      !verifyPkce(body.code_verifier, codePayload.codeChallenge)
    ) {
      return { ok: false, reason: "invalid_grant" };
    }

    const grant = await this.grantRepo.upsertActive(codePayload.userId, codePayload.role, client.client_id);
    if (!grant.ok) return { ok: false, reason: "temporarily_unavailable" };
    return {
      ok: true,
      value: {
        access_token: issueAccessToken(codePayload.userId, codePayload.role, client.client_id, grant.value.id),
        token_type: "Bearer",
        expires_in: ACCESS_TOKEN_EXPIRES_IN,
        scope: "profile",
      },
    };
  }

  async userInfo(token: string | null): Promise<OAuthFlowResult<OAuthUserInfo>> {
    const verified = token ? await verifyAccessToken(token, loadClients().map((client) => client.client_id)) : null;
    if (!verified) return { ok: false, reason: "invalid_token" };
    const info = await getUserInfo(this.profileRepo, verified.role, verified.userId);
    return info ? { ok: true, value: info } : { ok: false, reason: "invalid_token" };
  }

  listConnections(user: { sub: number; role: UserRole }): Promise<Awaited<ReturnType<IOAuthGrantRepository["listActive"]>>> {
    return this.grantRepo.listActive(user.sub, user.role);
  }

  async revokeConnection(id: number, user: { sub: number; role: UserRole }): Promise<OAuthFlowResult<true>> {
    const result = await this.grantRepo.revoke(id, user.sub, user.role);
    if (!result.ok) return { ok: false, reason: "temporarily_unavailable" };
    if (!result.value) return { ok: false, reason: "invalid_token" };
    try {
      await blockGrant(id);
    } catch {
      return { ok: false, reason: "temporarily_unavailable" };
    }
    return { ok: true, value: true };
  }
}

export type OAuthConnection = OAuthGrantDto;
