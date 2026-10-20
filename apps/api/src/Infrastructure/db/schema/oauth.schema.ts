import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, datetime, index, uniqueIndex } from "drizzle-orm/mysql-core";

/**
 * One row per (user, client) pair that has completed the authorization-code flow at least
 * once — the persisted half of OAuth state (authorization codes and access tokens themselves
 * stay in Valkey/stateless JWT, see `OAuthService.ts`). Exists solely to back the end-user
 * "connected apps" list + revoke action; access-token verification never queries this table
 * on the hot path (see `verifyAccessToken`'s Valkey blocklist check instead).
 */
export const oauthGrants = mysqlTable("oauth_grants", {
  id:         int("id").autoincrement().primaryKey(),
  userId:     int("user_id").notNull(),
  role:       varchar("role", { length: 20 }).notNull(),
  clientId:   varchar("client_id", { length: 100 }).notNull(),
  createdAt:  datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  lastUsedAt: datetime("last_used_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  revokedAt:  datetime("revoked_at", { mode: "date", fsp: 6 }),
}, (t) => [
  uniqueIndex("oauth_grants_user_role_client_unique").on(t.userId, t.role, t.clientId),
  index("idx_oauth_grants_user").on(t.userId, t.role),
]);

export type OAuthGrantRow = typeof oauthGrants.$inferSelect;
