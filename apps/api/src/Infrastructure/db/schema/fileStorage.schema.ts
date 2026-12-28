import { sql } from "drizzle-orm";
import { mysqlTable, char, varchar, int, bigint, datetime, json, index, uniqueIndex } from "drizzle-orm/mysql-core";

const now = sql`CURRENT_TIMESTAMP(6)`;

/**
 * Stored objects, one per distinct content. The key in the bucket is unique per row (not derived
 * from the content), so removing an object can never delete the bytes of a newer one.
 */
export const storageObjects = mysqlTable("storage_objects", {
  id:         char("id", { length: 36 }).primaryKey(),
  sha256:     char("sha256", { length: 64 }).notNull(),
  storageKey: varchar("storage_key", { length: 255 }).notNull(),
  sizeBytes:  bigint("size_bytes", { mode: "number" }).notNull(),
  /** Number of `storage_files` rows that point here; the object goes when the last one does. */
  refCount:   int("ref_count").notNull(),
  createdAt:  datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(now),
}, (t) => [uniqueIndex("storage_objects_sha256_unique").on(t.sha256)]);

/**
 * One row per uploaded file. LMS tables keep `id` in their `file_id` columns, without a foreign
 * key: a record whose file is gone stays and shows the file as unavailable.
 */
export const storageFiles = mysqlTable("storage_files", {
  id:         char("id", { length: 36 }).primaryKey(),
  objectId:   char("object_id", { length: 36 }).notNull().references(() => storageObjects.id),
  /** Tenant path, e.g. `lms/faculty:42/subject:301`; quotas and file-type rules apply by prefix. */
  scope:      varchar("scope", { length: 255 }).notNull(),
  folderPath: varchar("folder_path", { length: 255 }).notNull().default(""),
  name:       varchar("name", { length: 255 }).notNull(),
  mimeType:   varchar("mime_type", { length: 255 }).notNull(),
  sizeBytes:  bigint("size_bytes", { mode: "number" }).notNull(),
  visibility: varchar("visibility", { length: 8 }).notNull(),
  createdBy:  varchar("created_by", { length: 64 }).notNull(),
  createdAt:  datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(now),
  updatedAt:  datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(now),
}, (t) => [
  index("idx_storage_files_scope").on(t.scope, t.folderPath),
  index("idx_storage_files_created").on(t.createdAt, t.id),
  index("idx_storage_files_object").on(t.objectId),
]);

/** Byte limit for a scope and everything below it. */
export const storageQuotas = mysqlTable("storage_quotas", {
  scope:            varchar("scope", { length: 255 }).primaryKey(),
  limitBytes:       bigint("limit_bytes", { mode: "number" }).notNull(),
  softThresholdPct: int("soft_threshold_pct").notNull().default(80),
  setBy:            varchar("set_by", { length: 64 }).notNull(),
  updatedAt:        datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(now),
});

/** Allowed file types by scope prefix; `""` is the rule for everything without its own. */
export const storageFileTypePolicies = mysqlTable("storage_file_type_policies", {
  scopePrefix: varchar("scope_prefix", { length: 255 }).primaryKey(),
  allowedExt:  json("allowed_ext").$type<string[]>().notNull(),
  allowedMime: json("allowed_mime").$type<string[]>().notNull(),
  setBy:       varchar("set_by", { length: 64 }).notNull(),
  updatedAt:   datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(now),
});

/**
 * Limits of the whole account, a single row with `id = 1`. Without it the defaults apply (the R2
 * free plan), which are also the most they can be.
 */
export const storageLimits = mysqlTable("storage_limits", {
  id:                int("id").primaryKey(),
  storageBytesLimit: bigint("storage_bytes_limit", { mode: "number" }).notNull(),
  classAOpsLimit:    bigint("class_a_ops_limit", { mode: "number" }).notNull(),
  classBOpsLimit:    bigint("class_b_ops_limit", { mode: "number" }).notNull(),
  softThresholdPct:  int("soft_threshold_pct").notNull().default(90),
  setBy:             varchar("set_by", { length: 64 }).notNull(),
  updatedAt:         datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(now),
});

/**
 * Bucket operations per month (`YYYY-MM`, UTC). Stored bytes are not kept here: they are the sum
 * of `storage_objects`, so a new month never starts from zero.
 */
export const storageOperations = mysqlTable("storage_operations", {
  period:    char("period", { length: 7 }).primaryKey(),
  classAOps: bigint("class_a_ops", { mode: "number" }).notNull().default(0),
  classBOps: bigint("class_b_ops", { mode: "number" }).notNull().default(0),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(now),
});

/** Uploads, deletes and rule changes. Purged with the other operational logs (RETENTION.md). */
export const storageAuditLog = mysqlTable("storage_audit_log", {
  id:        int("id").autoincrement().primaryKey(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(now),
  actor:     varchar("actor", { length: 64 }).notNull(),
  action:    varchar("action", { length: 64 }).notNull(),
  scope:     varchar("scope", { length: 255 }),
  fileId:    char("file_id", { length: 36 }),
  // Only an app default: TiDB rejects a literal default on a JSON column.
  detail:    json("detail").$type<Record<string, unknown>>().notNull().$defaultFn(() => ({})),
}, (t) => [index("idx_storage_audit_created").on(t.createdAt, t.id)]);
