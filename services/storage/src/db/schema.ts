/**
 * Drizzle schema — Tapiz Storage v2.
 *
 * Mirrors planstorage.md section 9 SQL EXACTLY (table/column names, types,
 * defaults, indexes). This is the storage service's OWN Neon Postgres
 * database — no LMS tables here, no shared schema.
 */
import {
  pgTable,
  text,
  uuid,
  bigint,
  integer,
  smallint,
  boolean,
  timestamp,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
  bigserial,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

// ── storage_providers ───────────────────────────────────────────────────────
export const storageProviders = pgTable("storage_providers", {
  id: text("id").primaryKey(), // 'r2-primary', 'b2-replica', 'minio-local'
  kind: text("kind").notNull(), // 's3'
  endpoint: text("endpoint"),
  region: text("region"),
  bucket: text("bucket"),
  // Exactly one of these two is set. `credentialsRef` = env var NAME (Tapiz-owned
  // providers, resolved from process.env at deploy time). `credentialsCiphertext`
  // = AES-256-GCM envelope-encrypted blob (BYOS providers — an institution's own
  // access key/secret, see providers/credentialCrypto.ts). Never both, never plaintext.
  credentialsRef: text("credentials_ref"),
  credentialsCiphertext: text("credentials_ciphertext"),
  isDefault: boolean("is_default").notNull().default(false),
  // Marks a provider as institution-supplied (BYOS) vs. a Tapiz-owned shared
  // provider. Purely informational for the admin UI — selection logic is
  // driven entirely by provider_scope_bindings, not this flag.
  isByos: boolean("is_byos").notNull().default(false),
  createdAt: timestamptz("created_at").notNull().default(sql`now()`),
});

// ── provider_scope_bindings (opt-in BYOS: scope prefix -> provider) ────────
// Absence of a row for a scope means "use the default provider" (unchanged
// behavior for Starter/Pro and any Institution tenant that hasn't configured
// their own bucket). Only institutions that explicitly opt in get a row here.
export const providerScopeBindings = pgTable("provider_scope_bindings", {
  scopePrefix: text("scope_prefix").primaryKey(), // e.g. 'lms/faculty:42'
  providerId: text("provider_id")
    .notNull()
    .references(() => storageProviders.id),
  setBy: text("set_by").notNull(),
  createdAt: timestamptz("created_at").notNull().default(sql`now()`),
  updatedAt: timestamptz("updated_at").notNull().default(sql`now()`),
});

// ── provider_limits (free-tier / plan caps per provider) ───────────────────
// Not in planstorage.md section 9 — added to guard providers (e.g. R2 free tier:
// 10GB storage, 1M Class A ops/mo, 10M Class B ops/mo) that have no hard cap of
// their own and would otherwise silently bill/degrade past the free allotment.
export const providerLimits = pgTable("provider_limits", {
  providerId: text("provider_id")
    .primaryKey()
    .references(() => storageProviders.id),
  storageBytesLimit: bigint("storage_bytes_limit", { mode: "number" }),
  classAOpsLimit: bigint("class_a_ops_limit", { mode: "number" }),
  classBOpsLimit: bigint("class_b_ops_limit", { mode: "number" }),
  softThresholdPct: smallint("soft_threshold_pct").notNull().default(90),
  setBy: text("set_by").notNull(),
  updatedAt: timestamptz("updated_at").notNull().default(sql`now()`),
});

// ── provider_usage (rollup counter per provider per calendar month) ────────
// `period` = 'YYYY-MM'; a new period is a new row, so counters reset for free
// with no cron-driven delete step (R2's free-tier ops/storage caps are monthly).
export const providerUsage = pgTable("provider_usage", {
  providerId: text("provider_id")
    .notNull()
    .references(() => storageProviders.id),
  period: text("period").notNull(),
  storageBytes: bigint("storage_bytes", { mode: "number" }).notNull().default(0),
  classAOps: bigint("class_a_ops", { mode: "number" }).notNull().default(0),
  classBOps: bigint("class_b_ops", { mode: "number" }).notNull().default(0),
  updatedAt: timestamptz("updated_at").notNull().default(sql`now()`),
}, (t) => ({
  pk: primaryKey({ columns: [t.providerId, t.period] }),
}));

// ── buckets ──────────────────────────────────────────────────────────────────
export const buckets = pgTable("buckets", {
  id: text("id").primaryKey(),
  providerId: text("provider_id")
    .notNull()
    .references(() => storageProviders.id),
  name: text("name").notNull(),
  purpose: text("purpose"),
});

// ── objects (physical, content-addressable blobs) ──────────────────────────
export const objects = pgTable("objects", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  providerId: text("provider_id")
    .notNull()
    .references(() => storageProviders.id),
  bucketId: text("bucket_id").references(() => buckets.id),
  storageKey: text("storage_key").notNull(), // 'sha256/ab/cd/abcd…'
  sha256: text("sha256").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  refCount: integer("ref_count").notNull().default(1),
  createdAt: timestamptz("created_at").notNull().default(sql`now()`),
}, (t) => ({
  providerSha256Unique: uniqueIndex("objects_provider_sha256_idx").on(t.providerId, t.sha256),
}));

// ── files (logical file) ────────────────────────────────────────────────────
export const files = pgTable("files", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  scope: text("scope").notNull(), // 'lms/faculty:42/subject:301'
  folderPath: text("folder_path").notNull().default(""),
  name: text("name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(), // current version
  visibility: text("visibility").notNull().default("private"), // 'private'|'public'
  currentVersionId: uuid("current_version_id"), // logical FK -> file_versions.id (not enforced, avoids circular FK)
  scanStatus: text("scan_status").notNull().default("pending"), // 'pending'|'clean'|'infected'
  metadata: jsonb("metadata").notNull().default(sql`'{}'::jsonb`),
  createdBy: text("created_by").notNull(), // actor string from caller
  createdAt: timestamptz("created_at").notNull().default(sql`now()`),
  updatedAt: timestamptz("updated_at").notNull().default(sql`now()`),
  deletedAt: timestamptz("deleted_at"),
  purgeAfter: timestamptz("purge_after"),
}, (t) => ({
  // NOTE: spec's partial index (WHERE deleted_at IS NULL) applied via raw SQL in drizzle/0000_init.sql —
  // drizzle-orm's pgTable index builder doesn't yet support partial index predicates in this version.
  scopeFolderIdx: index("files_scope_folder_idx").on(t.scope, t.folderPath),
  nameTrgmIdx: index("files_name_trgm_idx").using("gin", sql`${t.name} gin_trgm_ops`),
  metadataIdx: index("files_metadata_idx").using("gin", t.metadata),
}));

// ── file_versions ────────────────────────────────────────────────────────────
export const fileVersions = pgTable("file_versions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  fileId: uuid("file_id")
    .notNull()
    .references(() => files.id, { onDelete: "cascade" }),
  objectId: uuid("object_id")
    .notNull()
    .references(() => objects.id),
  versionNo: integer("version_no").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  sha256: text("sha256").notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: timestamptz("created_at").notNull().default(sql`now()`),
}, (t) => ({
  fileVersionUnique: uniqueIndex("file_versions_file_version_idx").on(t.fileId, t.versionNo),
}));

// ── file_tags ─────────────────────────────────────────────────────────────────
export const fileTags = pgTable("file_tags", {
  fileId: uuid("file_id")
    .notNull()
    .references(() => files.id, { onDelete: "cascade" }),
  tag: text("tag").notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.fileId, t.tag] }),
  tagIdx: index("file_tags_tag_idx").on(t.tag),
}));

// ── file_type_policies ───────────────────────────────────────────────────────
export const fileTypePolicies = pgTable("file_type_policies", {
  scopePrefix: text("scope_prefix").primaryKey(), // '' = global default policy
  allowedExt: text("allowed_ext").array().notNull(),
  allowedMime: text("allowed_mime").array().notNull(),
  setBy: text("set_by").notNull(),
  updatedAt: timestamptz("updated_at").notNull().default(sql`now()`),
});

// ── quotas ────────────────────────────────────────────────────────────────────
export const quotas = pgTable("quotas", {
  scope: text("scope").primaryKey(),
  limitBytes: bigint("limit_bytes", { mode: "number" }).notNull(),
  softThresholdPct: smallint("soft_threshold_pct").notNull().default(80),
  setBy: text("set_by").notNull(),
  updatedAt: timestamptz("updated_at").notNull().default(sql`now()`),
});

// ── storage_usage (rollup counter per scope) ────────────────────────────────
export const storageUsage = pgTable("storage_usage", {
  scope: text("scope").primaryKey(),
  usedBytes: bigint("used_bytes", { mode: "number" }).notNull().default(0),
  fileCount: bigint("file_count", { mode: "number" }).notNull().default(0),
  reconciledAt: timestamptz("reconciled_at"),
});

// ── audit_log (append-only) ─────────────────────────────────────────────────
export const auditLog = pgTable("audit_log", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  ts: timestamptz("ts").notNull().default(sql`now()`),
  actor: text("actor").notNull(),
  action: text("action").notNull(), // 'file.upload','quota.set','filetype.set',…
  scope: text("scope"),
  fileId: uuid("file_id"),
  detail: jsonb("detail").notNull().default(sql`'{}'::jsonb`),
}, (t) => ({
  scopeTsIdx: index("audit_scope_ts_idx").on(t.scope, t.ts),
}));

// ── lifecycle_policies ───────────────────────────────────────────────────────
export const lifecyclePolicies = pgTable("lifecycle_policies", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  scopePrefix: text("scope_prefix").notNull(),
  rule: jsonb("rule").notNull(), // {type:'expire_after_days'|'max_versions'|'purge_deleted', …}
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamptz("created_at").notNull().default(sql`now()`),
});

// ── retention_policies ───────────────────────────────────────────────────────
export const retentionPolicies = pgTable("retention_policies", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  scopePrefix: text("scope_prefix").notNull(),
  minRetainDays: integer("min_retain_days"),
  legalHold: boolean("legal_hold").notNull().default(false),
  createdAt: timestamptz("created_at").notNull().default(sql`now()`),
  expiresAt: timestamptz("expires_at"),
});

// ── upload_sessions ──────────────────────────────────────────────────────────
export const uploadSessions = pgTable("upload_sessions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  scope: text("scope").notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  declaredSize: bigint("declared_size", { mode: "number" }).notNull(),
  declaredSha256: text("declared_sha256"),
  providerId: text("provider_id").notNull(),
  storageKey: text("storage_key").notNull(),
  uploadId: text("upload_id"),
  state: text("state").notNull().default("open"), // 'open'|'completed'|'aborted'|'expired'
  actor: text("actor").notNull(),
  createdAt: timestamptz("created_at").notNull().default(sql`now()`),
  expiresAt: timestamptz("expires_at").notNull(),
});

// ── jobs (async outbox) ──────────────────────────────────────────────────────
export const jobs = pgTable("jobs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  kind: text("kind").notNull(), // 'av_scan'|'lifecycle'|'purge'|'replicate'|'provider_migrate'|'session_gc'
  payload: jsonb("payload").notNull(),
  state: text("state").notNull().default("queued"),
  attempts: integer("attempts").notNull().default(0),
  runAfter: timestamptz("run_after").notNull().default(sql`now()`),
  lastError: text("last_error"),
});
