import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex, uuid, varchar, boolean, bigint } from "drizzle-orm/pg-core";
import { faculties, universities } from "./institution.schema";

export const webhookEndpoints = pgTable("webhook_endpoints", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
  url: text("url").notNull(),
  universityId: integer("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: integer("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  secretCiphertext: text("secret_ciphertext").notNull(),
  active: boolean("active").notNull().default(true),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("idx_webhook_endpoints_scope_active").on(t.universityId, t.facultyId, t.active)]);

export const webhookSubscriptions = pgTable("webhook_subscriptions", {
  id: serial("id").primaryKey(),
  endpointId: integer("endpoint_id").notNull().references(() => webhookEndpoints.id, { onDelete: "cascade" }),
  eventType: varchar("event_type", { length: 120 }).notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("uq_webhook_subscriptions_endpoint_event").on(t.endpointId, t.eventType), index("idx_webhook_subscriptions_event_active").on(t.eventType, t.active)]);

export const outboxEvents = pgTable("outbox_events", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  eventId: uuid("event_id").defaultRandom().notNull(),
  eventType: varchar("event_type", { length: 120 }).notNull(),
  aggregateType: varchar("aggregate_type", { length: 80 }).notNull(),
  aggregateId: varchar("aggregate_id", { length: 120 }),
  universityId: integer("university_id").references(() => universities.id, { onDelete: "cascade" }),
  facultyId: integer("faculty_id").references(() => faculties.id, { onDelete: "cascade" }),
  payload: jsonb("payload").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("uq_outbox_events_event_id").on(t.eventId),
  index("idx_outbox_events_pending").on(t.publishedAt, t.createdAt)
    .where(sql`${t.publishedAt} IS NULL`),
]);

export const webhookDeliveries = pgTable("webhook_deliveries", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  outboxEventId: bigint("outbox_event_id", { mode: "number" }).notNull().references(() => outboxEvents.id, { onDelete: "cascade" }),
  endpointId: integer("endpoint_id").notNull().references(() => webhookEndpoints.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  attemptCount: integer("attempt_count").notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  lastStatusCode: integer("last_status_code"),
  lastError: varchar("last_error", { length: 500 }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("uq_webhook_deliveries_event_endpoint").on(t.outboxEventId, t.endpointId), index("idx_webhook_deliveries_queue").on(t.status, t.nextAttemptAt, t.lockedUntil), index("idx_webhook_deliveries_endpoint_created").on(t.endpointId, t.createdAt)]);

export type WebhookEndpointRow = typeof webhookEndpoints.$inferSelect;
export type WebhookSubscriptionRow = typeof webhookSubscriptions.$inferSelect;
export type OutboxEventRow = typeof outboxEvents.$inferSelect;
export type WebhookDeliveryRow = typeof webhookDeliveries.$inferSelect;
