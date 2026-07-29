-- ============================================================================
-- webauthn_credentials — passkeys / WebAuthn (#155).
--
-- Keyed by (user_id, role) rather than a foreign key, because there is no single
-- user table to reference: an account lives in exactly one of `students`,
-- `assistants`, `super_admins` or `faculty_managers`. This mirrors the identity
-- model the existing 2FA code already uses (TwoFaIdentity { id, role }).
--
-- The cost is explicit and accepted: Postgres cannot cascade a delete here, so
-- removing an account leaves its passkeys behind. WebauthnCredentialRepository
-- .deleteForUser is the cleanup path and must be called from account deletion.
-- An orphan row is inert — sign-in resolves the account after verifying the
-- credential, and a missing account fails the login — but it should still be
-- swept rather than accumulated.
--
-- credential_id is globally unique per the WebAuthn spec, so it carries a unique
-- index: it is also the only thing the browser returns at assertion time, which
-- is what makes the discoverable-credential ("usernameless") sign-in possible.
--
-- counter is bigint, not integer: the spec allows a full uint32 and some
-- authenticators seed it high, which would overflow a signed 32-bit column.
--
-- Additive and IF NOT EXISTS throughout: safe to re-run, touches no existing rows.
-- Mirrors webauthnCredentials in src/Infrastructure/db/schema/auth.schema.ts.
-- ============================================================================

CREATE TABLE IF NOT EXISTS webauthn_credentials (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL,
  role          VARCHAR(20) NOT NULL,
  credential_id TEXT NOT NULL UNIQUE,
  public_key    TEXT NOT NULL,
  counter       BIGINT NOT NULL DEFAULT 0,
  aaguid        VARCHAR(36),
  label         VARCHAR(100) NOT NULL,
  device_type   VARCHAR(32),
  backed_up     BOOLEAN NOT NULL DEFAULT FALSE,
  transports    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at  TIMESTAMPTZ
);

-- Every owner-facing query (list, count, revoke, cleanup) is scoped by both
-- columns, so the composite index matches the access pattern exactly.
CREATE INDEX IF NOT EXISTS idx_webauthn_credentials_user
  ON webauthn_credentials (user_id, role);
