import { createHash, randomBytes, timingSafeEqual } from "crypto";
import jwt from "jsonwebtoken";
import { getReadyValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import { JWT_SECRET } from "../../../shared/config";
import type { UserRole, PlanType } from "../../../Domain/types";
import type { IOAuthProfileRepository } from "../../../Domain/repositories/oauth/IOAuthProfileRepository";
import { effectivePlan, entitlementsForPlan, type BindingPlanSnapshot } from "./entitlementResolver";

// OAuth 2.0 Authorization Code + PKCE — LMS as identity provider for trusted
// first-party clients (Tapiz Boards). See tapiz-boards/SSO_PLAN.md.

const CODE_TTL_S = 60;
const ACCESS_TOKEN_TTL_S = 300;
const CODE_KEY_PREFIX = "oauth:code:";
const REVOKED_GRANT_KEY_PREFIX = "oauth:revoked-grant:";

export type OAuthClient = {
  client_id: string;
  /** SHA-256 hex of the client secret — the plaintext never lives in env. */
  client_secret_sha256: string;
  redirect_uris: string[];
};

export type AuthorizationCodePayload = {
  userId: number;
  role: UserRole;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
};

export type OAuthUserInfo = {
  sub: string;
  email: string;
  given_name: string;
  family_name: string;
  role: UserRole;
  index_program?: string;
  index_number?: number;
  index_year?: number;
  university_id?: number;
  faculty_id?: number;
  university_short_name?: string;
  faculty_short_name?: string;
  /** Effective plan for this user (strongest active faculty/university license). */
  plan: PlanType;
  /** Feature keys the user is entitled to; spokes gate paid features off this. */
  entitlements: string[];
  /** Last time the user's effective license changed — lets spokes detect staleness. */
  updated_at: string | null;
};

export function loadClients(): OAuthClient[] {
  const raw = process.env.OAUTH_CLIENTS;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as OAuthClient[];
    return Array.isArray(parsed) ? parsed.filter(c => c?.client_id && c?.client_secret_sha256 && Array.isArray(c?.redirect_uris)) : [];
  } catch {
    return [];
  }
}

export function findClient(clientId: string): OAuthClient | null {
  return loadClients().find(c => c.client_id === clientId) ?? null;
}

/** Exact-match allowlist — no wildcard/prefix matching by design. */
export function isAllowedRedirectUri(client: OAuthClient, redirectUri: string): boolean {
  return client.redirect_uris.includes(redirectUri);
}

export function verifyClientSecret(client: OAuthClient, providedSecret: string): boolean {
  const expected = Buffer.from(client.client_secret_sha256, "hex");
  const actual = createHash("sha256").update(providedSecret).digest();
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function verifyPkce(codeVerifier: string, codeChallenge: string): boolean {
  const computed = Buffer.from(createHash("sha256").update(codeVerifier).digest().toString("base64url"));
  const expected = Buffer.from(codeChallenge);
  return computed.length === expected.length && timingSafeEqual(computed, expected);
}

export async function createAuthorizationCode(payload: AuthorizationCodePayload): Promise<string> {
  const code = randomBytes(32).toString("base64url");
  const valkey = await getReadyValkeyClient();
  await valkey.set(CODE_KEY_PREFIX + code, JSON.stringify(payload), "EX", CODE_TTL_S);
  return code;
}

/** Atomic single-use read: GETDEL guarantees a replayed code sees nothing. */
export async function consumeAuthorizationCode(code: string): Promise<AuthorizationCodePayload | null> {
  const valkey = await getReadyValkeyClient();
  const raw = (await valkey.call("GETDEL", CODE_KEY_PREFIX + code)) as string | null;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthorizationCodePayload;
  } catch {
    return null;
  }
}

// Access token claims are deliberately NOT a valid LMS session payload:
// `sub` is a string ("role:id") and `aud` is the client — the LMS `authenticate`
// middleware requires a numeric `sub`, so this token can never be replayed
// against regular LMS endpoints. `gid` (grant id, the persisted oauth_grants row)
// lets an already-issued token be revoked before its 300s TTL naturally expires —
// see verifyAccessToken's blocklist check and revokeGrant() below.
export function issueAccessToken(userId: number, role: UserRole, clientId: string, grantId: number): string {
  return jwt.sign(
    { sub: `${role}:${userId}`, scope: "profile", gid: grantId },
    JWT_SECRET,
    { algorithm: "HS256", expiresIn: ACCESS_TOKEN_TTL_S, audience: clientId },
  );
}

/**
 * Revocation for a token still within its (short, 300s max) TTL: a Valkey key with a TTL
 * matching the token's remaining lifetime, checked by verifyAccessToken. This is deliberately
 * NOT a DB read on the hot path — connected-apps revoke is rare and this list is tiny/short-lived
 * (never outlives one access token's lifetime), unlike the persisted oauth_grants row which is
 * the source of truth for the "connected apps" list itself.
 */
export async function blockGrant(grantId: number): Promise<void> {
  const valkey = await getReadyValkeyClient();
  await valkey.set(REVOKED_GRANT_KEY_PREFIX + grantId, "1", "EX", ACCESS_TOKEN_TTL_S);
}

async function isGrantBlocked(grantId: number): Promise<boolean> {
  const valkey = await getReadyValkeyClient();
  return (await valkey.exists(REVOKED_GRANT_KEY_PREFIX + grantId)) === 1;
}

export async function verifyAccessToken(
  token: string,
  clientIds: string[],
): Promise<{ userId: number; role: UserRole; grantId: number } | null> {
  if (clientIds.length === 0) return null;
  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"],
      audience: clientIds as [string, ...string[]],
    }) as jwt.JwtPayload;
    const [role, idStr] = String(decoded.sub ?? "").split(":");
    const userId = Number(idStr);
    const grantId = Number(decoded.gid);
    if (!role || !Number.isInteger(userId) || !Number.isInteger(grantId)) return null;
    if (await isGrantBlocked(grantId)) return null;
    return { userId, role: role as UserRole, grantId };
  } catch {
    return null;
  }
}

export const ACCESS_TOKEN_EXPIRES_IN = ACCESS_TOKEN_TTL_S;

/** Profile-only claims — never expose password/2FA/TOTP material here. */
export async function getUserInfo(profileRepo: IOAuthProfileRepository, role: UserRole, userId: number): Promise<OAuthUserInfo | null> {
  const row = await profileRepo.getProfile(role, userId);
  if (!row || row.isActive === false) return null;

  // Pripadnost (kratka imena) + license snapshot (plan) — Boards koristi short name
  // za izolaciju po fakultetu; plan/entitlements idu u token za monetizaciju.
  // Plan kolone su denormalizovane na faculty/university redovima, pa nema dodatnih upita.
  let universityShort: string | undefined;
  let facultyShort: string | undefined;
  const bindingSnapshots: BindingPlanSnapshot[] = [];
  let licenseUpdatedAt: Date | null = null;
  if (row.facultyId != null) {
    const fac = await profileRepo.getFacultyBinding(row.facultyId);
    facultyShort = fac?.shortName ?? undefined;
    if (fac) {
      bindingSnapshots.push({ plan: fac.plan, licenseActive: fac.licenseActive, licenseExpiresAt: fac.licenseExpiresAt });
      if (fac.licenseUpdatedAt) licenseUpdatedAt = fac.licenseUpdatedAt;
    }
  }
  if (row.universityId != null) {
    const uni = await profileRepo.getUniversityBinding(row.universityId);
    universityShort = uni?.shortName ?? undefined;
    if (uni) {
      bindingSnapshots.push({ plan: uni.plan, licenseActive: uni.licenseActive, licenseExpiresAt: uni.licenseExpiresAt });
      if (uni.licenseUpdatedAt && (!licenseUpdatedAt || uni.licenseUpdatedAt > licenseUpdatedAt)) licenseUpdatedAt = uni.licenseUpdatedAt;
    }
  }

  const plan = effectivePlan(bindingSnapshots);
  const entitlements = await entitlementsForPlan(plan);

  return {
    sub:         `${role}:${userId}`,
    email:       row.email,
    given_name:  row.firstName,
    family_name: row.lastName,
    role,
    ...(row.smer           !== undefined && { index_program: row.smer }),
    ...(row.indexNumber    !== undefined && { index_number: row.indexNumber }),
    ...(row.enrollmentYear !== undefined && { index_year: row.enrollmentYear }),
    ...(row.universityId != null && { university_id: row.universityId }),
    ...(row.facultyId    != null && { faculty_id: row.facultyId }),
    ...(universityShort  !== undefined && { university_short_name: universityShort }),
    ...(facultyShort     !== undefined && { faculty_short_name: facultyShort }),
    plan,
    entitlements,
    updated_at: licenseUpdatedAt ? licenseUpdatedAt.toISOString() : null,
  };
}

/** `authorize` must refuse deactivated accounts before issuing a code. */
export async function isUserActive(profileRepo: IOAuthProfileRepository, role: UserRole, userId: number): Promise<boolean> {
  const row = await profileRepo.getProfile(role, userId);
  return !!row && row.isActive !== false;
}
