import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { JWT_REFRESH_EXPIRY, JWT_REFRESH_SECRET, JWT_SECRET } from "../../../../shared/config";
import type { IRefreshTokenRepository } from "../../../../Domain/repositories/auth/IRefreshTokenRepository";
import type { ActiveSessionDto } from "../../../../Domain/dto/auth/ActiveSessionDto";
import { markSessionFamilyRevoked } from "./sessionFamilyAccess";
import { isSessionRefreshRole, type SessionRefreshRole } from "../../../../Domain/types";

export type RefreshIdentity = {
  userId: number;
  role: SessionRefreshRole;
};

export interface RefreshSessionIssue {
  token: string;
  familyId: string;
}

/** Why a refresh attempt failed, so the caller can react to a replay differently from an expiry. */
type RefreshFailure = "invalid" | "expired" | "reused";

export type RefreshVerification =
  | {
    ok: true;
    identity: RefreshIdentity;
    jti: string;
    /**
     * The jti the spent token was recorded as replaced by. The replacement MUST be issued under
     * this id (pass it to `issue`), otherwise `replaced_by` names a token that was never minted
     * and the chain it exists to record is fiction.
     */
    successorJti?: string;
    familyId?: string;
    familyCreatedAt?: Date;
    clientName?: string | null;
  }
  | { ok: false; reason: RefreshFailure; identity?: RefreshIdentity };

const REFRESH_ISSUER = "tapiz-rest-api";
const REFRESH_AUDIENCE = "tapiz-session-refresh";

/**
 * Issues a token that is accepted only by the refresh endpoint, never by API auth middleware.
 *
 * Tokens rotate: every refresh spends the presented token and issues a new one (#158). The
 * store is what makes that possible — a stateless JWT cannot tell a legitimate refresh from a
 * replay of a token that was already spent, because both are validly signed and unexpired.
 *
 * The store is optional. Without a repository the service falls back to the previous stateless
 * behaviour, so the code can deploy before its migration is applied rather than failing every
 * refresh in the window between the two.
 */
export class RefreshTokenService {
  constructor(private readonly repo?: IRefreshTokenRepository) {}

  /**
   * Mints a token and records its `jti`.
   *
   * The store write is awaited rather than fired off: on Vercel the function is frozen as soon
   * as the response is sent, so a token that was handed out but never recorded would be
   * rejected as unknown on its first use.
   */
  /** Backward-compatible token-only issuance used by older call sites and rotation tests. */
  async issue(identity: RefreshIdentity, options: string | { jti?: string; familyId?: string; clientName?: string | null; familyCreatedAt?: Date } = {}): Promise<string> {
    return (await this.issueSession(identity, typeof options === "string" ? { jti: options } : options)).token;
  }

  /** Session-aware issuance for auth endpoints that need the opaque family id in the access JWT. */
  async issueSession(identity: RefreshIdentity, options: { jti?: string; familyId?: string; clientName?: string | null; familyCreatedAt?: Date } = {}): Promise<RefreshSessionIssue> {
    // `jtiOverride` carries the successor id that `consume` already wrote into the spent token's
    // `replaced_by`. Minting a fresh id here instead would leave that column pointing at a token
    // that does not exist in the table, so the rotation chain could not be followed at all.
    const jti = options.jti ?? randomUUID();
    const familyId = options.familyId ?? randomUUID();
    const token = jwt.sign(
      { sub: identity.userId, role: identity.role, tokenUse: "refresh" },
      JWT_REFRESH_SECRET,
      {
        algorithm: "HS256",
        audience: REFRESH_AUDIENCE,
        issuer: REFRESH_ISSUER,
        expiresIn: JWT_REFRESH_EXPIRY as jwt.SignOptions["expiresIn"],
        jwtid: jti,
      },
    );

    if (this.repo) {
      await this.repo.create({
        jti,
        userId: identity.userId,
        role: identity.role,
        expiresAt: expiryOf(token),
        familyId,
        clientName: options.clientName ?? null,
        familyCreatedAt: options.familyCreatedAt,
      });
    }
    return { token, familyId };
  }

  async issueForAccessToken(
    accessToken: string,
    role: RefreshIdentity["role"],
    options?: { jti?: string; familyId?: string; clientName?: string | null; familyCreatedAt?: Date },
  ): Promise<RefreshSessionIssue> {
    const payload = jwt.verify(accessToken, JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string") throw new Error("Access token has an invalid payload");
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0 || payload.role !== role || payload.tokenUse === "refresh") {
      throw new Error("Access token is missing a valid session identity");
    }
    return this.issueSession({ userId, role }, options);
  }

  /**
   * Verifies the token's signature and claims. Says nothing about whether it has been spent —
   * that requires the store, and is what `consume` is for.
   */
  verify(token: string): RefreshIdentity | null {
    const decoded = this.decode(token);
    return decoded ? decoded.identity : null;
  }

  /**
   * Spends a refresh token and reports what happened.
   *
   * A token that verifies but is already spent is the reuse case: the legitimate client rotated
   * away from it, so a second presentation means someone else has a copy. The response is to
   * revoke the entire family rather than just this token, because the attacker may already hold
   * the successor. That does sign the real user out of every device, which is the intended
   * trade: a forced re-login is a far smaller cost than an attacker holding a live session.
   */
  async consume(token: string): Promise<RefreshVerification> {
    const decoded = this.decode(token);
    if (!decoded) {
      return { ok: false, reason: isExpired(token) ? "expired" : "invalid" };
    }
    const { identity, jti } = decoded;

    // No store configured: previous stateless behaviour, no rotation, no reuse detection.
    if (!this.repo) return { ok: true, identity, jti };

    const stored = await this.repo.findByJti(jti);
    if (!stored) {
      // Signed, unexpired, but unknown. Either it was issued before the store existed, or it was
      // forged with a leaked secret. Treated as invalid rather than reuse: there is no family to
      // revoke, and signing the account out on a token we never issued would be a denial-of-
      // service lever for anyone holding the old secret.
      return { ok: false, reason: "invalid", identity };
    }

    if (stored.revokedAt) return { ok: false, reason: "invalid", identity };

    const successor = randomUUID();
    const claimed = await this.repo.markUsed(jti, successor, new Date());
    if (!claimed) {
      // Lost the race, or presented a token that was already spent. Both are reuse.
      await this.revokeAll(identity, [stored.familyId]);
      return { ok: false, reason: "reused", identity };
    }

    return { ok: true, identity, jti, successorJti: successor, familyId: stored.familyId, familyCreatedAt: stored.familyCreatedAt, clientName: stored.clientName };
  }

  /** Explicit sign-out. Best-effort: an unknown token is already unusable. */
  async revoke(token: string): Promise<void> {
    if (!this.repo) return;
    const decoded = this.decode(token);
    if (!decoded) return;
    // A revoked row anywhere in the family revokes the family's access tokens too, so the
    // marker has to be published here as well, not only on the explicit session-revoke paths.
    const stored = await this.repo.findByJti(decoded.jti);
    await this.repo.revoke(decoded.jti, new Date());
    if (stored) await markSessionFamilyRevoked(decoded.identity.userId, decoded.identity.role, stored.familyId);
  }

  async listActiveSessions(identity: RefreshIdentity, currentFamilyId?: string): Promise<ActiveSessionDto[]> {
    if (!this.repo) return [];
    const families = await this.repo.listActiveFamilies(identity.userId, identity.role, new Date());
    return families.map((family) => ({ ...family, isCurrent: family.id === currentFamilyId }));
  }

  async revokeSession(identity: RefreshIdentity, familyId: string): Promise<boolean> {
    if (!this.repo) return false;
    const revoked = await this.repo.revokeFamily(identity.userId, identity.role, familyId, new Date());
    if (revoked) await markSessionFamilyRevoked(identity.userId, identity.role, familyId);
    return revoked;
  }

  /** Ends every session of one account: after a password reset, or when a token is replayed. */
  async revokeAll(identity: RefreshIdentity, alsoFamilyIds: string[] = []): Promise<void> {
    if (!this.repo) return;
    const families = await this.repo.listActiveFamilies(identity.userId, identity.role, new Date());
    await this.repo.revokeAllForUser(identity.userId, identity.role, new Date());
    await Promise.all([...new Set([...alsoFamilyIds, ...families.map((family) => family.id)])]
      .map((id) => markSessionFamilyRevoked(identity.userId, identity.role, id)));
  }

  async revokeOtherSessions(identity: RefreshIdentity, currentFamilyId: string): Promise<number> {
    if (!this.repo) return 0;
    const sessions = await this.listActiveSessions(identity, currentFamilyId);
    const revoked = await this.repo.revokeOtherFamilies(identity.userId, identity.role, currentFamilyId, new Date());
    await Promise.all(sessions
      .filter((session) => session.id !== currentFamilyId)
      .map((session) => markSessionFamilyRevoked(identity.userId, identity.role, session.id)));
    return revoked;
  }

  private decode(token: string): { identity: RefreshIdentity; jti: string } | null {
    try {
      const payload = jwt.verify(token, JWT_REFRESH_SECRET, {
        algorithms: ["HS256"],
        audience: REFRESH_AUDIENCE,
        issuer: REFRESH_ISSUER,
      });
      if (typeof payload === "string") return null;
      const userId = Number(payload.sub);
      if (!Number.isInteger(userId) || userId <= 0) return null;
      if (payload.tokenUse !== "refresh") return null;
      if (typeof payload.role !== "string" || !isSessionRefreshRole(payload.role)) return null;
      if (typeof payload.jti !== "string" || payload.jti === "") return null;
      return { identity: { userId, role: payload.role }, jti: payload.jti };
    } catch {
      return null;
    }
  }
}

/** Reads `exp` off a freshly signed token so the stored expiry cannot drift from the JWT's. */
function expiryOf(token: string): Date {
  const payload = jwt.decode(token);
  if (payload && typeof payload !== "string" && typeof payload.exp === "number") {
    return new Date(payload.exp * 1000);
  }
  // Unreachable for a token this service just signed; a week keeps retention bounded regardless.
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
}

/** Distinguishes an expired token from a malformed one, for the caller's error message. */
function isExpired(token: string): boolean {
  try {
    jwt.verify(token, JWT_REFRESH_SECRET, {
      algorithms: ["HS256"],
      audience: REFRESH_AUDIENCE,
      issuer: REFRESH_ISSUER,
      ignoreExpiration: true,
    });
    return true;
  } catch {
    return false;
  }
}
