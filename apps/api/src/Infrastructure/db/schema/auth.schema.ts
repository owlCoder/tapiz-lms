import {
  pgTable, serial, varchar, integer, boolean, text, timestamp, smallint, bigint, index,
} from "drizzle-orm/pg-core";

export const assistants = pgTable("assistants", {
  id:                serial("id").primaryKey(),
  email:             varchar("email", { length: 150 }).notNull().unique(),
  passwordHash:      text("passwordHash").notNull(),
  firstName:         varchar("firstName", { length: 100 }).notNull(),
  lastName:          varchar("lastName", { length: 100 }).notNull().default(""),
  isActive:          boolean("isActive").notNull().default(true),
  lastLoginAt:       timestamp("lastLoginAt", { withTimezone: true }),
  twoFactorEnabled:  boolean("twoFactorEnabled").notNull().default(false),
  twoFactorMethod:   varchar("twoFactorMethod", { length: 10 }).notNull().default("email"),
  totpSecret:        text("totpSecret"),
  totpRecoveryCodes: text("totpRecoveryCodes"),
  createdAt:         timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  universityId:      integer("universityId"),
  facultyId:         integer("facultyId"),
  departmentId:      integer("departmentId"),
  chairId:           integer("chairId"),
  // Default true: preserves today's always-on behavior for the existing per-session summary mail.
  sessionSummaryEmailEnabled: boolean("sessionSummaryEmailEnabled").notNull().default(true),
  // Default false: new feature, opt-in only.
  //
  // Superseded by `digestCadence` (#71) but deliberately kept: dropping it in the same deploy
  // that adds the replacement would break any warm Vercel instance still running the previous
  // build. Both are written together so they never disagree; drop this in a later migration once
  // no deployed build reads it.
  weeklyDigestEmailEnabled:   boolean("weeklyDigestEmailEnabled").notNull().default(false),
  // Digest cadence (#71): 'off' | 'daily' | 'weekly'. A three-state choice, so not a second
  // boolean — two booleans would make "daily AND weekly" representable and force every reader to
  // invent a precedence rule. Values are constrained by Zod at the edge and a CHECK in
  // `sql/migrations/2026-07-29_digest_cadence.sql`; existing opted-in assistants are backfilled to
  // 'weekly' there, so nobody's digest changes on deploy.
  digestCadence:              varchar("digestCadence", { length: 10 }).notNull().default("off"),
});

export const students = pgTable("students", {
  id:                serial("id").primaryKey(),
  smer:              varchar("smer", { length: 10 }).notNull().default("PR"),
  // Not unique on its own — uniqueness is the partial index unique_student_enrollment
  // over (smer, indexNumber, enrollmentYear) WHERE allowDuplicateIndex = FALSE (see SQL).
  indexNumber:       integer("indexNumber").notNull(),
  enrollmentYear:    integer("enrollmentYear").notNull(),
  lastName:          varchar("lastName", { length: 100 }).notNull(),
  firstName:         varchar("firstName", { length: 100 }).notNull(),
  email:             varchar("email", { length: 150 }).notNull().unique(),
  passwordHash:      text("passwordHash").notNull(),
  grupa:             smallint("grupa"),
  isActive:          boolean("isActive").notNull().default(true),
  isApproved:        boolean("isApproved").notNull().default(false),
  twoFactorEnabled:  boolean("twoFactorEnabled").notNull().default(false),
  twoFactorMethod:   varchar("twoFactorMethod", { length: 10 }).notNull().default("email"),
  totpSecret:        text("totpSecret"),
  totpRecoveryCodes: text("totpRecoveryCodes"),
  createdAt:         timestamp("createdAt", { withTimezone: true }).notNull().defaultNow(),
  universityId:      integer("universityId"),
  facultyId:         integer("facultyId"),
  // Explicit admin override: when true, this row is exempt from the
  // (smer, indexNumber, enrollmentYear) uniqueness guard for the rare but
  // valid case of two students sharing the same index in the same direction/year.
  allowDuplicateIndex: boolean("allowDuplicateIndex").notNull().default(false),
  // Notification snooze (#86): while set and in the future, the unread badge reads 0 so exam-week
  // noise stops nagging. Notifications are still created and still listed — only the count is
  // muted, so nothing is lost and the student can read them whenever they choose.
  notificationsSnoozedUntil: timestamp("notifications_snoozed_until", { withTimezone: true }),
  // Digest cadence (#71): 'off' | 'daily' | 'weekly'. Students have never received a digest, so
  // every existing row stays 'off' — there is no backfill. Enrolling a whole student body into a
  // recurring email without asking is how the channel gets muted, and a periodic summary is not
  // safely "transactional" under CAN-SPAM/GDPR reasoning. Students opt in from settings.
  digestCadence:             varchar("digestCadence", { length: 10 }).notNull().default("off"),
});

export const superAdmins = pgTable("super_admins", {
  id:                serial("id").primaryKey(),
  email:             text("email").notNull().unique(),
  passwordHash:      text("password_hash").notNull(),
  firstName:         text("first_name").notNull(),
  lastName:          text("last_name").notNull(),
  twoFactorEnabled:  boolean("two_factor_enabled").default(true),
  twoFactorMethod:   text("two_factor_method").default("totp"),
  totpSecret:        text("totp_secret"),
  totpRecoveryCodes: text("totp_recovery_codes"),
  lastLoginAt:       timestamp("last_login_at", { withTimezone: true }),
  isActive:          boolean("is_active").default(true),
  createdAt:         timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const facultyManagers = pgTable("faculty_managers", {
  id:                serial("id").primaryKey(),
  facultyId:         integer("faculty_id").notNull(),
  email:             text("email").notNull().unique(),
  passwordHash:      text("password_hash").notNull(),
  firstName:         text("first_name").notNull(),
  lastName:          text("last_name").notNull(),
  twoFactorEnabled:  boolean("two_factor_enabled").default(true),
  twoFactorMethod:   text("two_factor_method").default("totp"),
  totpSecret:        text("totp_secret"),
  totpRecoveryCodes: text("totp_recovery_codes"),
  lastLoginAt:       timestamp("last_login_at", { withTimezone: true }),
  isActive:          boolean("is_active").default(true),
  createdAt:         timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/**
 * Passkeys / WebAuthn credentials (#155).
 *
 * Keyed by `(userId, role)` rather than a foreign key, because there is no single user table to
 * point at: an account lives in one of `students`, `assistants`, `super_admins` or
 * `faculty_managers`. This mirrors `TwoFaIdentity { id, role }`, which the existing 2FA code
 * already uses to address a user across those four tables.
 *
 * The cost of that choice is explicit: the database cannot cascade a delete, so removing an
 * account leaves its credentials behind. `WebAuthnCredentialRepository.deleteForUser` is the
 * cleanup path and must be called from the account-deletion flows. An orphan row is inert (it can
 * never authenticate, since login resolves the account first), but it should still be swept.
 */
export const webauthnCredentials = pgTable("webauthn_credentials", {
  id:           serial("id").primaryKey(),
  userId:       integer("user_id").notNull(),
  role:         varchar("role", { length: 20 }).notNull(),
  /** Base64URL credential ID from the authenticator. Globally unique, hence the unique index. */
  credentialId: text("credential_id").notNull().unique(),
  /** Base64URL COSE public key. Verification material only, safe at rest. */
  publicKey:    text("public_key").notNull(),
  /**
   * Signature counter. Authenticators that implement it increment on every assertion, so a value
   * that fails to advance is the documented signal of a cloned authenticator. Stored as bigint:
   * the spec allows a full uint32 and some authenticators seed it high.
   */
  counter:      bigint("counter", { mode: "number" }).notNull().default(0),
  /** AAGUID of the authenticator model, kept for support ("which key is this?"). */
  aaguid:       varchar("aaguid", { length: 36 }),
  /** User-supplied label, so a person with several keys can tell them apart when revoking one. */
  label:        varchar("label", { length: 100 }).notNull(),
  /** `platform` (Face ID, Windows Hello) vs `cross-platform` (a roaming security key). */
  deviceType:   varchar("device_type", { length: 32 }),
  /** Whether the credential is synced to a passkey provider rather than bound to one device. */
  backedUp:     boolean("backed_up").notNull().default(false),
  /** Transports hint, comma-separated. Improves the browser prompt on subsequent logins. */
  transports:   text("transports"),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastUsedAt:   timestamp("last_used_at", { withTimezone: true }),
});

/**
 * Successful sign-ins, one row per session issued (#159).
 *
 * Keyed `(user_id, role)` for the same reason as `webauthn_credentials`: there is no single user
 * table to reference, so this cannot be a foreign key and Postgres cannot cascade. Rows are pruned
 * by the retention job rather than by account deletion.
 *
 * This is deliberately separate from `audit_logs`. Audit rows are an administrative record with a
 * fixed shape; these carry per-sign-in network and device detail, are read on the hot login path to
 * decide whether a sign-in is new, and have a much shorter retention. Mixing them would put device
 * columns on every audit row and make the login lookup scan a far larger table.
 */
export const loginEvents = pgTable("login_events", {
  id:          serial("id").primaryKey(),
  userId:      integer("user_id").notNull(),
  role:        varchar("role", { length: 20 }).notNull(),
  /**
   * Truncated client IP: IPv4 keeps three octets, IPv6 keeps the /48 prefix. Never the full
   * address. The full value would be a stronger signal but is personal data we have no need to
   * retain, and on university WiFi hundreds of students already share one public address.
   */
  ipPrefix:    varchar("ip_prefix", { length: 45 }),
  /** Coarse device description parsed from the user agent, never the raw header. */
  device:      varchar("device", { length: 120 }),
  /** How the session was started: `password`, `passkey`, `qr`, `two_factor`, `refresh`. */
  method:      varchar("method", { length: 20 }).notNull(),
  /** True when nothing in this account's recent history matched, i.e. what triggered the email. */
  isNewDevice: boolean("is_new_device").notNull().default(false),
  /** Set only when a notification was actually dispatched, so a retry cannot double-send. */
  notifiedAt:  timestamp("notified_at", { withTimezone: true }),
  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // The hot-path lookup is "recent sign-ins for this account", newest first.
  index("idx_login_events_user_created").on(t.userId, t.role, t.createdAt),
  // Retention prunes by age across all accounts.
  index("idx_login_events_created").on(t.createdAt),
]);

export type LoginEventRow = typeof loginEvents.$inferSelect;

/**
 * Issued refresh tokens, one row per token, for rotation and reuse detection (#158).
 *
 * Refresh tokens were previously stateless JWTs: `RefreshTokenService` minted a `jti` and
 * never stored it, so a stolen token stayed valid for its full lifetime and nothing could
 * distinguish a legitimate refresh from a replay of a token that had already been spent.
 * Detecting that requires remembering which tokens have been issued and which were consumed,
 * which is what this table is.
 *
 * Keyed `(user_id, role)` like `login_events` and `webauthn_credentials`: there is no single
 * user table to reference, so this cannot be a foreign key.
 *
 * Only the token's `jti` is stored, never the token itself. The JWT stays signed and
 * self-describing; this table records its identity and status, so a leak of this table does
 * not hand anyone a usable credential.
 */
export const refreshTokens = pgTable("refresh_tokens", {
  id:         serial("id").primaryKey(),
  /** The JWT's `jti`. Unique because reuse detection is exactly "have I seen this id spent?". */
  jti:        varchar("jti", { length: 64 }).notNull().unique(),
  userId:     integer("user_id").notNull(),
  role:       varchar("role", { length: 20 }).notNull(),
  /** Stable opaque identifier for a rotating session family. Never derived from a token id. */
  familyId:   varchar("family_id", { length: 36 }).notNull(),
  /** Coarse client label only (for example “Web browser”); never a raw UA, IP, or fingerprint. */
  clientName: varchar("client_name", { length: 120 }),
  familyCreatedAt: timestamp("family_created_at", { withTimezone: true }).notNull().defaultNow(),
  /**
   * The token issued when this one was rotated away. Populating it is what turns a plain
   * "revoked" flag into a reuse signal: presenting a token that already has a successor means
   * the token was replayed, not merely expired.
   */
  replacedBy: varchar("replaced_by", { length: 64 }),
  /** Set when the token is spent. A second presentation after this is the reuse case. */
  usedAt:     timestamp("used_at", { withTimezone: true }),
  /**
   * Set when the token is invalidated without being spent, either by an explicit sign-out or
   * by the family-wide revocation that follows a detected reuse.
   */
  revokedAt:  timestamp("revoked_at", { withTimezone: true }),
  /** Mirrors the JWT `exp`, so retention can prune without decoding tokens. */
  expiresAt:  timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // Family-wide revocation after a detected reuse: every live token for this account.
  index("idx_refresh_tokens_user").on(t.userId, t.role),
  index("idx_refresh_tokens_family").on(t.userId, t.role, t.familyId),
  // Retention prunes by expiry across all accounts.
  index("idx_refresh_tokens_expires").on(t.expiresAt),
]);

export type RefreshTokenRow = typeof refreshTokens.$inferSelect;

export type AssistantRow     = typeof assistants.$inferSelect;
export type StudentRow       = typeof students.$inferSelect;
export type SuperAdminRow    = typeof superAdmins.$inferSelect;
export type FacultyManagerRow = typeof facultyManagers.$inferSelect;
export type WebauthnCredentialRow = typeof webauthnCredentials.$inferSelect;
