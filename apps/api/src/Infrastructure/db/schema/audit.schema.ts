import { sql } from "drizzle-orm";
import { mysqlTable, int, varchar, longtext, datetime, index, mysqlEnum } from "drizzle-orm/mysql-core";
import { auditActions, type AuditAction } from "../../../Domain/models/AuditLog";

// The native MySQL enum is derived from the Domain's canonical action list so
// the DB enum and Domain type stay in sync (single source of truth in Domain).

export type { AuditAction };

export const auditLogs = mysqlTable("audit_logs", {
  id:         int("id").autoincrement().primaryKey(),
  actorId:    int("actor_id").notNull(),
  actorRole:  varchar("actor_role", { length: 30 }).notNull(),
  facultyId:  int("faculty_id"),
  action:     mysqlEnum("action", auditActions).notNull(),
  entityType: varchar("entity_type", { length: 60 }),
  entityId:   int("entity_id"),
  meta:       longtext("meta"),
  createdAt:  datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_audit_faculty_created").on(t.facultyId, t.createdAt),
  index("idx_audit_actor_created").on(t.actorId, t.createdAt),
  index("idx_audit_created_at").on(t.createdAt),
]);

export type AuditLogRow = typeof auditLogs.$inferSelect;
