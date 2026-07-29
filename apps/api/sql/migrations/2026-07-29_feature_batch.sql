-- ============================================================================
-- 2026-07-29 — feature batch (#155, #158, #159, #163, #171), merged.
--
-- Supersedes the five per-feature files this replaces:
--   2026-07-29_invoice_dunning.sql        (#163)
--   2026-07-29_document_templates.sql     (#171)
--   2026-07-29_webauthn_credentials.sql   (#155)
--   2026-07-29_login_events.sql           (#159)
--   2026-07-29_refresh_tokens.sql         (#158)
--
-- Merged into one file because they ship as one deploy: applying a subset leaves the
-- application half-migrated in ways that fail at runtime rather than at startup.
--
-- ALL OF IT IS ADDITIVE AND `IF NOT EXISTS` THROUGHOUT. Safe to re-run, cannot affect
-- existing rows. Dev already has every statement here (applied 2026-07-29, so re-running
-- against dev is a no-op).
--
-- ---------------------------------------------------------------------------
-- TWO SECTIONS GATE THE DEPLOY. Apply this file BEFORE or WITH the code:
--
--   * billing.invoices (#163) — the invoice row mapper reads both new columns, so
--     EVERY invoice read breaks without them, not just the reminder cron.
--
--   * refresh_tokens (#158) — `RefreshTokenService` accepts the repository as an
--     optional constructor argument, but DI (buildAuthServices.ts:59) always supplies
--     it, so the stateless fallback is UNREACHABLE in the running application. With
--     the code live and this table absent, issuing a refresh token INSERTs into a
--     table that does not exist and every student and assistant login fails with 500.
--     The optional argument exists for unit tests. It is not a degradation path.
--
-- The remaining three degrade quietly and do not gate: an absent `login_events` means
-- an empty history (which suppresses alerts rather than firing them), and absent
-- `webauthn_credentials` / `document_templates` mean those features simply have no rows.
-- ============================================================================


-- ============================================================================
-- 1. billing.invoices — dunning (#163)   [GATES DEPLOY]
--
-- dunning_stage is a counter, NOT a "last reminded at" timestamp. Reminders run on a
-- fixed schedule (7 / 14 / 30 days past due) and each level must fire exactly once.
-- With a stage, a cron that runs twice in one day cannot re-send the same reminder,
-- and a missed day cannot silently swallow a level.
--
-- Both columns are additive with defaults, so existing invoices start at stage 0 and
-- enter the schedule only if they are still unpaid and past due. No historical invoice
-- is retroactively pulled into the reminder flow.
-- ============================================================================

ALTER TABLE billing.invoices
  ADD COLUMN IF NOT EXISTS dunning_stage integer NOT NULL DEFAULT 0;

ALTER TABLE billing.invoices
  ADD COLUMN IF NOT EXISTS dunning_last_sent_at timestamptz;

-- The cron looks only at issued, unpaid, past-due invoices. A partial index keeps that
-- lookup cheap no matter how many paid invoices accumulate over the years.
CREATE INDEX IF NOT EXISTS idx_invoices_dunning_due
  ON billing.invoices (due_date, dunning_stage)
  WHERE status = 'issued' AND paid_at IS NULL;


-- ============================================================================
-- 2. refresh_tokens — rotation and reuse detection (#158)   [GATES DEPLOY]
--
-- Refresh tokens were stateless JWTs: the service minted a `jti` and never stored it, so
-- a stolen token stayed valid for its full lifetime and a replay was indistinguishable
-- from a legitimate refresh. This table is that memory.
--
-- Only the `jti` is stored, never the token itself. The JWT stays signed and
-- self-describing; this records its identity and status, so a leak of this table hands
-- nobody a usable credential.
--
-- `(user_id, role)` is not a foreign key for the same reason as the two tables below:
-- an account lives in one of four user tables, so there is nothing single to reference
-- and Postgres cannot cascade. Rows are pruned by the retention job, which prunes by
-- `expires_at` rather than age — an unexpired token is a live credential regardless of
-- how old it is.
-- ============================================================================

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


-- ============================================================================
-- 3. webauthn_credentials — passkeys / WebAuthn (#155)
--
-- Keyed by (user_id, role) rather than a foreign key, because there is no single user
-- table to reference: an account lives in exactly one of `students`, `assistants`,
-- `super_admins` or `faculty_managers`. This mirrors the identity model the existing
-- 2FA code already uses (TwoFaIdentity { id, role }).
--
-- The cost is explicit and accepted: Postgres cannot cascade a delete here, so removing
-- an account leaves its passkeys behind. WebauthnCredentialRepository.deleteForUser is
-- the cleanup path and must be called from account deletion. An orphan row is inert —
-- sign-in resolves the account after verifying the credential, and a missing account
-- fails the login — but it should still be swept rather than accumulated.
--
-- credential_id is globally unique per the WebAuthn spec, so it carries a unique index:
-- it is also the only thing the browser returns at assertion time, which is what makes
-- discoverable-credential ("usernameless") sign-in possible.
--
-- counter is BIGINT, not INTEGER: the spec allows a full uint32 and some authenticators
-- seed it high, which would overflow a signed 32-bit column.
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

-- Every owner-facing query (list, count, revoke, cleanup) is scoped by both columns,
-- so the composite index matches the access pattern exactly.
CREATE INDEX IF NOT EXISTS idx_webauthn_credentials_user
  ON webauthn_credentials (user_id, role);


-- ============================================================================
-- 4. login_events — sign-in recording and new-device alerts (#159)
--
-- Nothing recorded logins before this. An empty table means "no history", and an account
-- with no history is never flagged, so applying this late produces silence rather than a
-- wave of false alerts.
--
-- Deliberately NOT merged into `audit_logs`: audit rows are an administrative record with
-- a fixed shape, while these carry per-sign-in network/device detail, are read on the hot
-- login path, and have a shorter retention (6 months vs 12 — the familiarity window is
-- only 90 days, so older rows are already ignored). Merging would put device columns on
-- every audit row and make the login lookup scan a far larger table.
--
-- The full IP is never stored: ip_prefix keeps /24 (IPv4) or /48 (IPv6). Exact matching
-- would be actively worse, since mobile networks reassign addresses constantly. `device`
-- is a parsed label with the browser version deliberately dropped, so an auto-update does
-- not make a familiar device look new.
-- ============================================================================

CREATE TABLE IF NOT EXISTS login_events (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER      NOT NULL,
  role          VARCHAR(20)  NOT NULL,
  ip_prefix     VARCHAR(45),
  device        VARCHAR(120),
  method        VARCHAR(20)  NOT NULL,
  is_new_device BOOLEAN      NOT NULL DEFAULT FALSE,
  notified_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Hot path: "recent sign-ins for this account, newest first".
CREATE INDEX IF NOT EXISTS idx_login_events_user_created
  ON login_events (user_id, role, created_at);

-- Retention prunes by age across all accounts.
CREATE INDEX IF NOT EXISTS idx_login_events_created
  ON login_events (created_at);


-- ============================================================================
-- 5. document_templates — faculty document templates (#171)
--
-- Complements the built-in starter templates, which are hardcoded in the web app
-- (apps/web/src/features/documents/templates/documentTemplates.ts) and ship with the
-- product. This table holds user-created ones: an assistant saves a document they already
-- wrote so colleagues at the same faculty can start from it.
--
-- faculty_id is intentionally NOT a foreign key. It mirrors assistants."facultyId", which
-- is also a bare integer: faculties belong to the institution registry (a control-plane
-- domain) while documents are tenant data, and the tenancy rules in apps/api/CLAUDE.md
-- forbid new SQL that joins across that boundary.
--
-- created_by uses ON DELETE SET NULL rather than CASCADE: a template outlives its author,
-- and removing a departing colleague's account must not delete the faculty's shared library.
-- ============================================================================

CREATE TABLE IF NOT EXISTS document_templates (
  id            SERIAL PRIMARY KEY,
  faculty_id    INTEGER NOT NULL,
  name          VARCHAR(200) NOT NULL,
  description   VARCHAR(500),
  content       JSONB NOT NULL DEFAULT '{"type":"doc","content":[]}'::jsonb,
  header_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  footer_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  page_config   JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by    INTEGER REFERENCES assistants(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_document_templates_faculty
  ON document_templates (faculty_id);

-- One template name per faculty: the gallery lists them by name, so duplicates would be
-- indistinguishable to the person picking one.
CREATE UNIQUE INDEX IF NOT EXISTS document_templates_faculty_name_unique
  ON document_templates (faculty_id, name);
