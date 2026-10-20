import { sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { index, int, json, mysqlTable, longtext, datetime, uniqueIndex, varchar, boolean, bigint } from "drizzle-orm/mysql-core";
import { faculties, universities } from "./institution.schema";

export const webhookEndpoints = mysqlTable("webhook_endpoints", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
  url: longtext("url").notNull(),
  universityId: int("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: int("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  secretCiphertext: longtext("secret_ciphertext").notNull(),
  active: boolean("active").notNull().default(true),
  createdBy: int("created_by").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [index("idx_webhook_endpoints_scope_active").on(t.universityId, t.facultyId, t.active)]);

export const webhookSubscriptions = mysqlTable("webhook_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  endpointId: int("endpoint_id").notNull().references(() => webhookEndpoints.id, { onDelete: "cascade" }),
  eventType: varchar("event_type", { length: 120 }).notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [uniqueIndex("uq_webhook_subscriptions_endpoint_event").on(t.endpointId, t.eventType), index("idx_webhook_subscriptions_event_active").on(t.eventType, t.active)]);

export const outboxEvents = mysqlTable("outbox_events", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  eventId: varchar("event_id", { length: 36 }).$defaultFn(randomUUID).notNull(),
  eventType: varchar("event_type", { length: 120 }).notNull(),
  aggregateType: varchar("aggregate_type", { length: 80 }).notNull(),
  aggregateId: varchar("aggregate_id", { length: 120 }),
  universityId: int("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: int("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  payload: json("payload").notNull(),
  occurredAt: datetime("occurred_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  publishedAt: datetime("published_at", { mode: "date", fsp: 6 }),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  uniqueIndex("uq_outbox_events_event_id").on(t.eventId),
  index("idx_outbox_events_pending").on(t.publishedAt, t.createdAt),
]);

export const webhookDeliveries = mysqlTable("webhook_deliveries", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  outboxEventId: bigint("outbox_event_id", { mode: "number" }).notNull().references(() => outboxEvents.id, { onDelete: "cascade" }),
  endpointId: int("endpoint_id").notNull().references(() => webhookEndpoints.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  attemptCount: int("attempt_count").notNull().default(0),
  nextAttemptAt: datetime("next_attempt_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  lockedUntil: datetime("locked_until", { mode: "date", fsp: 6 }),
  lastStatusCode: int("last_status_code"),
  lastError: varchar("last_error", { length: 500 }),
  deliveredAt: datetime("delivered_at", { mode: "date", fsp: 6 }),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [uniqueIndex("uq_webhook_deliveries_event_endpoint").on(t.outboxEventId, t.endpointId), index("idx_webhook_deliveries_queue").on(t.status, t.nextAttemptAt, t.lockedUntil), index("idx_webhook_deliveries_endpoint_created").on(t.endpointId, t.createdAt)]);

export type WebhookEndpointRow = typeof webhookEndpoints.$inferSelect;
export type WebhookSubscriptionRow = typeof webhookSubscriptions.$inferSelect;
export type OutboxEventRow = typeof outboxEvents.$inferSelect;
export type WebhookDeliveryRow = typeof webhookDeliveries.$inferSelect;
