import { z } from "zod";

// RFC 7636: code_challenge / code_verifier are 43-128 chars of [A-Za-z0-9-._~]
// (challenge is base64url of SHA-256, so the narrower charset also matches).
const CODE_CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;
const CODE_VERIFIER_RE = /^[A-Za-z0-9\-._~]{43,128}$/;
const AUTH_CODE_RE = /^[A-Za-z0-9_-]{20,128}$/;

export const oauthAuthorizeBodySchema = z.object({
  client_id:             z.string().min(1).max(100),
  redirect_uri:          z.string().url().max(500),
  state:                 z.string().max(500).optional(),
  scope:                 z.string().max(100).optional(),
  code_challenge:        z.string().regex(CODE_CHALLENGE_RE, "Neispravan code_challenge"),
  code_challenge_method: z.literal("S256"),
});

export const oauthTokenBodySchema = z.object({
  grant_type:    z.literal("authorization_code"),
  code:          z.string().regex(AUTH_CODE_RE, "Neispravan code"),
  code_verifier: z.string().regex(CODE_VERIFIER_RE, "Neispravan code_verifier"),
  client_id:     z.string().min(1).max(100),
  // Optional in the body — the client may authenticate via HTTP Basic instead.
  client_secret: z.string().min(1).max(200).optional(),
  redirect_uri:  z.string().url().max(500),
});

export type OAuthAuthorizeBody = z.infer<typeof oauthAuthorizeBodySchema>;
export type OAuthTokenBody = z.infer<typeof oauthTokenBodySchema>;

export const oauthConnectionIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
