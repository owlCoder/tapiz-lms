import { z } from "zod";
import { PLAN_TYPES } from "../../../Domain/types";

/**
 * RFC 6749 §5.2 error shape — consumed by Auth.js (oauth4webapi) and other OAuth2 client
 * libraries, not by our own UI, so all three oauth routes use this instead of the app-wide
 * `errorEnvelopeSchema`. Mirrors `oauthRoutes.ts`'s pre-existing `oauthError()` helper exactly.
 */
export const oauthErrorSchema = z.object({
  error: z.string(),
  error_description: z.string(),
});

/** Mirrors `createAuthorizationCode()`'s caller in `POST /authorize`'s 200 response. */
export const oauthAuthorizeResultSchema = z.object({
  code: z.string(),
  state: z.string().nullable(),
});

/** Mirrors `POST /token`'s 200 response (RFC 6749 §5.1 access token response). */
export const oauthTokenResultSchema = z.object({
  access_token: z.string(),
  token_type: z.literal("Bearer"),
  expires_in: z.int(),
  scope: z.string(),
});

/** Mirrors `OAuthUserInfo` (`Application/services/oauth/OAuthService.ts`) — `GET /userinfo`'s 200 response. */
export const oauthUserInfoResultSchema = z.object({
  sub: z.string(),
  email: z.string(),
  given_name: z.string(),
  family_name: z.string(),
  role: z.enum(["student", "assistant", "faculty_manager", "super_admin"]),
  index_program: z.string().optional(),
  index_number: z.int().optional(),
  index_year: z.int().optional(),
  university_id: z.int().optional(),
  faculty_id: z.int().optional(),
  university_short_name: z.string().optional(),
  faculty_short_name: z.string().optional(),
  plan: z.enum(PLAN_TYPES),
  entitlements: z.array(z.string()),
  updated_at: z.string().nullable(),
});

/** Mirrors `OAuthGrantDto` (`Domain/repositories/oauth/IOAuthGrantRepository.ts`) — one row of `GET /connections`'s 200 response. */
export const oauthConnectionSchema = z.object({
  id: z.int(),
  clientId: z.string(),
  createdAt: z.string(),
  lastUsedAt: z.string(),
});

export const oauthConnectionListSchema = z.array(oauthConnectionSchema);

export const oauthOkResultSchema = z.object({ ok: z.literal(true) });
