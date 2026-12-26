import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, boolean, longtext, datetime, smallint, bigint, index, uniqueIndex } from "drizzle-orm/mysql-core";
import { IDLE_LOCK_DISABLED_MINUTES } from "../../../Domain/models/IdleLock";
import { faculties, universities, departments, chairs } from "./institution.schema";

export const assistants = mysqlTable("assistants", {
  id:                int("id").autoincrement().primaryKey(),
  email:             varchar("email", { length: 320 }).notNull().unique(),
  passwordHash:      longtext("passwordHash").notNull(),
  firstName:         varchar("firstName", { length: 100 }).notNull(),
  lastName:          varchar("lastName", { length: 100 }).notNull().default(""),
  isActive:          boolean("isActive").notNull().default(true),
  lastLoginAt:       datetime("lastLoginAt", { mode: "date", fsp: 6 }),
  twoFactorEnabled:  boolean("twoFactorEnabled").notNull().default(false),
  twoFactorMethod:   varchar("twoFactorMethod", { length: 10 }).notNull().default("email"),
  totpSecret:        longtext("totpSecret"),
  totpRecoveryCodes: longtext("totpRecoveryCodes"),
  createdAt:         datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  universityId:      int("universityId").references(() => universities.id, { onDelete: "no action" }),
  facultyId:         int("facultyId").references(() => faculties.id, { onDelete: "no action" }),
  departmentId:      int("departmentId").references(() => departments.id, { onDelete: "set null" }),
  chairId:           int("chairId").references(() => chairs.id, { onDelete: "set null" }),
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
  // Minutes of inactivity before the web app locks, or zero for disabled.
  idleLockMinutes:            int("idle_lock_minutes").notNull().default(IDLE_LOCK_DISABLED_MINUTES).$defaultFn(() => IDLE_LOCK_DISABLED_MINUTES),
});

export const students = mysqlTable("students", {
  id:                int("id").autoincrement().primaryKey(),
  smer:              varchar("smer", { length: 10 }).notNull().default("PR"),
  // Not unique on its own — uniqueness is the partial index unique_student_enrollment
  // over (smer, indexNumber, enrollmentYear) WHERE allowDuplicateIndex = FALSE (see SQL).
  indexNumber:       int("indexNumber").notNull(),
  enrollmentYear:    int("enrollmentYear").notNull(),
  lastName:          varchar("lastName", { length: 100 }).notNull(),
  firstName:         varchar("firstName", { length: 100 }).notNull(),
  email:             varchar("email", { length: 320 }).notNull().unique(),
  passwordHash:      longtext("passwordHash").notNull(),
  grupa:             smallint("grupa"),
  isActive:          boolean("isActive").notNull().default(true),
  isApproved:        boolean("isApproved").notNull().default(false),
  // Who approved a pending self-registration, written in the same UPDATE as isApproved. Null for
  // rows approved before this was recorded and for accounts created already approved by staff.
  approvedAt:        datetime("approvedAt", { mode: "date", fsp: 6 }),
  approvedById:      int("approvedById"),
  approvedByRole:    varchar("approvedByRole", { length: 20 }),
  twoFactorEnabled:  boolean("twoFactorEnabled").notNull().default(false),
  twoFactorMethod:   varchar("twoFactorMethod", { length: 10 }).notNull().default("email"),
  totpSecret:        longtext("totpSecret"),
  totpRecoveryCodes: longtext("totpRecoveryCodes"),
  createdAt:         datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  universityId:      int("universityId").references(() => universities.id, { onDelete: "no action" }),
  facultyId:         int("facultyId").references(() => faculties.id, { onDelete: "no action" }),
  // Explicit admin override: when true, this row is exempt from the
  // (smer, indexNumber, enrollmentYear) uniqueness guard for the rare but
  // valid case of two students sharing the same index in the same direction/year.
  allowDuplicateIndex: boolean("allowDuplicateIndex").notNull().default(false),
  enrollmentUniqueGuard: int("enrollment_unique_guard").generatedAlwaysAs(sql`IF(allowDuplicateIndex = 0, 1, NULL)`, { mode: "virtual" }),
  // Notification snooze (#86): while set and in the future, the unread badge reads 0 so exam-week
  // noise stops nagging. Notifications are still created and still listed — only the count is
  // muted, so nothing is lost and the student can read them whenever they choose.
  notificationsSnoozedUntil: datetime("notifications_snoozed_until", { mode: "date", fsp: 6 }),
  // Digest cadence (#71): 'off' | 'daily' | 'weekly'. Students have never received a digest, so
  // every existing row stays 'off' — there is no backfill. Enrolling a whole student body into a
  // recurring email without asking is how the channel gets muted, and a periodic summary is not
  // safely "transactional" under CAN-SPAM/GDPR reasoning. Students opt in from settings.
  digestCadence:             varchar("digestCadence", { length: 10 }).notNull().default("off"),
}, (t) => [
  uniqueIndex("unique_student_enrollment").on(t.smer, t.indexNumber, t.enrollmentYear, t.enrollmentUniqueGuard),
]);

export const superAdmins = mysqlTable("super_admins", {
  id:                int("id").autoincrement().primaryKey(),
  email:             varchar("email", { length: 320 }).notNull().unique(),
  passwordHash:      longtext("password_hash").notNull(),
  firstName:         longtext("first_name").notNull(),
  lastName:          longtext("last_name").notNull(),
  twoFactorEnabled:  boolean("two_factor_enabled").default(true),
  twoFactorMethod:   longtext("two_factor_method").default(sql`('totp')`).$defaultFn(() => "totp"),
  totpSecret:        longtext("totp_secret"),
  totpRecoveryCodes: longtext("totp_recovery_codes"),
  lastLoginAt:       datetime("last_login_at", { mode: "date", fsp: 6 }),
  isActive:          boolean("is_active").default(true),
  createdAt:         datetime("created_at", { mode: "date", fsp: 6 }).default(sql`CURRENT_TIMESTAMP(6)`),
});

export const facultyManagers = mysqlTable("faculty_managers", {
  id:                int("id").autoincrement().primaryKey(),
  facultyId:         int("faculty_id").notNull().references(() => faculties.id, { onDelete: "no action" }),
  email:             varchar("email", { length: 320 }).notNull().unique(),
  passwordHash:      longtext("password_hash").notNull(),
  firstName:         longtext("first_name").notNull(),
  lastName:          longtext("last_name").notNull(),
  twoFactorEnabled:  boolean("two_factor_enabled").default(true),
  twoFactorMethod:   longtext("two_factor_method").default(sql`('totp')`).$defaultFn(() => "totp"),
  totpSecret:        longtext("totp_secret"),
  totpRecoveryCodes: longtext("totp_recovery_codes"),
  lastLoginAt:       datetime("last_login_at", { mode: "date", fsp: 6 }),
  isActive:          boolean("is_active").default(true),
  createdAt:         datetime("created_at", { mode: "date", fsp: 6 }).default(sql`CURRENT_TIMESTAMP(6)`),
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
 * account leaves its credentials behind. Passkeys are no longer offered; the table is kept. The
 * cleanup path and must be called from the account-deletion flows. An orphan row is inert (it can
 * never authenticate, since login resolves the account first), but it should still be swept.
 */
export const webauthnCredentials = mysqlTable("webauthn_credentials", {
  id:           int("id").autoincrement().primaryKey(),
  userId:       int("user_id").notNull(),
  role:         varchar("role", { length: 20 }).notNull(),
  /** Base64URL credential ID from the authenticator. Globally unique, hence the unique index. */
  credentialId: varchar("credential_id", { length: 768 }).notNull().unique(),
  /** Base64URL COSE public key. Verification material only, safe at rest. */
  publicKey:    longtext("public_key").notNull(),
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
  transports:   longtext("transports"),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  lastUsedAt:   datetime("last_used_at", { mode: "date", fsp: 6 }),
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
export const loginEvents = mysqlTable("login_events", {
  id:          int("id").autoincrement().primaryKey(),
  userId:      int("user_id").notNull(),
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
  notifiedAt:  datetime("notified_at", { mode: "date", fsp: 6 }),
  createdAt:   datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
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
export const refreshTokens = mysqlTable("refresh_tokens", {
  id:         int("id").autoincrement().primaryKey(),
  /** The JWT's `jti`. Unique because reuse detection is exactly "have I seen this id spent?". */
  jti:        varchar("jti", { length: 64 }).notNull().unique(),
  userId:     int("user_id").notNull(),
  role:       varchar("role", { length: 20 }).notNull(),
  /** Stable opaque identifier for a rotating session family. Never derived from a token id. */
  familyId:   varchar("family_id", { length: 36 }).notNull(),
  /** Coarse client label only (for example “Web browser”); never a raw UA, IP, or fingerprint. */
  clientName: varchar("client_name", { length: 120 }),
  familyCreatedAt: datetime("family_created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  /**
   * The token issued when this one was rotated away. Populating it is what turns a plain
   * "revoked" flag into a reuse signal: presenting a token that already has a successor means
   * the token was replayed, not merely expired.
   */
  replacedBy: varchar("replaced_by", { length: 64 }),
  /** Set when the token is spent. A second presentation after this is the reuse case. */
  usedAt:     datetime("used_at", { mode: "date", fsp: 6 }),
  /**
   * Set when the token is invalidated without being spent, either by an explicit sign-out or
   * by the family-wide revocation that follows a detected reuse.
   */
  revokedAt:  datetime("revoked_at", { mode: "date", fsp: 6 }),
  /** Mirrors the JWT `exp`, so retention can prune without decoding tokens. */
  expiresAt:  datetime("expires_at", { mode: "date", fsp: 6 }).notNull(),
  createdAt:  datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  lastSeenAt: datetime("last_seen_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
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
