-- Refresh-token rotation and reuse detection (#158).
--
-- Refresh tokens were stateless JWTs: `RefreshTokenService` minted a `jti` and never stored it,
-- so a stolen token stayed valid for its full lifetime and nothing could distinguish a
-- legitimate refresh from a replay of an already-spent token. This table is that memory.
--
-- Only the `jti` is stored, never the token. The JWT stays signed and self-describing; this
-- records its identity and status, so a leak of this table hands nobody a usable credential.
--
-- `(user_id, role)` is not a foreign key for the same reason as `login_events` and
-- `webauthn_credentials`: an account lives in one of four user tables, so there is nothing
-- single to reference and Postgres cannot cascade. Rows are pruned by the retention job.
--
-- Additive and IF NOT EXISTS throughout: safe to re-run, cannot affect existing rows.
--
-- This migration does NOT gate its deploy. `RefreshTokenService` takes the repository as an
-- optional dependency and falls back to the previous stateless behaviour when it is absent, so
-- shipping the code before this runs means "no rotation yet", not "every refresh fails".

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          SERIAL PRIMARY KEY,
  jti         VARCHAR(64) NOT NULL UNIQUE,
  user_id     INTEGER NOT NULL,
  role        VARCHAR(20) NOT NULL,
  replaced_by VARCHAR(64),
  used_at     TIMESTAMPTZ,
  revoked_at  TIMESTAMPTZ,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Family-wide revocation after a detected reuse: every live token for one account.
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user
  ON refresh_tokens (user_id, role);

-- Retention prunes by expiry across all accounts.
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires
  ON refresh_tokens (expires_at);
