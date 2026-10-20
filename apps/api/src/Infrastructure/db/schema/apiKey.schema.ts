import { mysqlTable, int, varchar, json, datetime, index, uniqueIndex, bigint } from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { universities, faculties } from "./institution.schema";

// Machine-to-machine access keys ("Direction B" integrations — an external system pulls
// data via a key instead of LMS pushing to it). Only a sha256 hash is ever stored; the
// plaintext secret is shown once at creation time, same principle as password hashing.
export const apiKeys = mysqlTable("api_keys", {
  id:            int("id").autoincrement().primaryKey(),
  name:          varchar("name", { length: 150 }).notNull(),
  keyHash:       varchar("keyHash", { length: 64 }).notNull().unique(),
  // First few chars of the plaintext secret, kept for display ("tp_live_ab12...") — never
  // enough to reconstruct or brute-force the key, just a human-recognizable identifier.
  keyPrefix:     varchar("keyPrefix", { length: 16 }).notNull(),
  keyPrefixUniqueGuard: varchar("key_prefix_unique_guard", { length: 16 })
    .generatedAlwaysAs(sql`IF(CHAR_LENGTH(keyPrefix) = 16, keyPrefix, NULL)`, { mode: "virtual" }),
  // Exactly one of universityId/facultyId is set (mirrors LicenseBoundType) — enforced in
  // ApiKeyService, not at the DB level (no CHECK constraint, consistent with license.schema.ts).
  universityId:  int("universityId").references(() => universities.id),
  facultyId:     int("facultyId").references(() => faculties.id),
  scopes:        json("scopes").$type<string[]>().notNull(),
  // Actor id from the JWT `sub` claim — polymorphic (faculty_manager or super_admin, two
  // different tables), so intentionally not FK-enforced (same rationale as license.schema.ts's
  // comment on universityId/facultyId: no CHECK/FK possible across two tables cleanly).
  createdBy:     int("createdBy").notNull(),
  createdAt:     datetime("createdAt", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  lastUsedAt:    datetime("lastUsedAt", { mode: "date", fsp: 6 }),
  revokedAt:     datetime("revokedAt", { mode: "date", fsp: 6 }),
  // Lifetime count of successful `verify()` calls — purely observational usage metric for the
  // FM/admin dashboard. Never used to throttle/limit requests (apps/api/CLAUDE.md forbids rate
  // limiting entirely — shared university WiFi IPs make it meaningless and harmful).
  requestCount:  bigint("requestCount", { mode: "number" }).notNull().default(0),
}, (t) => [
  index("idx_api_keys_university").on(t.universityId),
  index("idx_api_keys_faculty").on(t.facultyId),
  // Legacy rows have a 10-character prefix and remain verifiable through the fallback path.
  // New rows use 16 characters and are unique at the database boundary.
  uniqueIndex("uq_api_keys_key_prefix_v2").on(t.keyPrefixUniqueGuard),
]);

export type ApiKeyRow = typeof apiKeys.$inferSelect;
