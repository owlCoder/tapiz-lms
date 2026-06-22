import { pgTable, serial, integer, varchar, text, timestamp, index, pgEnum } from "drizzle-orm/pg-core";
import { auditActions, type AuditAction } from "../../../Domain/models/AuditLog";

// Runtime pgEnum is derived from the Domain's canonical action list so the DB
// enum and the Domain type stay in sync (single source of truth in Domain).
export const auditActionEnum = pgEnum("audit_action", auditActions);

export type { AuditAction };

export const auditLogs = pgTable("audit_logs", {
  id:         serial("id").primaryKey(),
  actorId:    integer("actor_id").notNull(),
  actorRole:  varchar("actor_role", { length: 30 }).notNull(),
  facultyId:  integer("faculty_id"),
  action:     auditActionEnum("action").notNull(),
  entityType: varchar("entity_type", { length: 60 }),
  entityId:   integer("entity_id"),
  meta:       text("meta"),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_audit_faculty_created").on(t.facultyId, t.createdAt),
  index("idx_audit_actor_created").on(t.actorId, t.createdAt),
  index("idx_audit_created_at").on(t.createdAt),
]);

export type AuditLogRow = typeof auditLogs.$inferSelect;
