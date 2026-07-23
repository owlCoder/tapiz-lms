import {
  pgTable, serial, integer, varchar, boolean, text, timestamp, index,
} from "drizzle-orm/pg-core";
import { faculties } from "./institution.schema";

/** Bookable physical inventory item owned by a faculty (room / equipment / lab). */
export const resources = pgTable("resources", {
  id:         serial("id").primaryKey(),
  facultyId:  integer("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  name:       varchar("name", { length: 200 }).notNull(),
  type:       varchar("type", { length: 20 }).notNull().default("room"), // room | equipment | lab
  capacity:   integer("capacity"),
  description: text("description").notNull().default(""),
  isActive:   boolean("is_active").notNull().default(true),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_resources_faculty").on(t.facultyId),
  index("idx_resources_faculty_active").on(t.facultyId, t.isActive),
]);

export const resourceBookings = pgTable("resource_bookings", {
  id:            serial("id").primaryKey(),
  resourceId:    integer("resource_id").notNull().references(() => resources.id, { onDelete: "cascade" }),
  // Null for guest bookings (FM types a free-text guest name/email instead of picking an assistant).
  bookedByUserId: integer("booked_by_user_id"),
  bookedByRole:  varchar("booked_by_role", { length: 20 }).notNull(), // assistant | faculty_manager
  startTime:     timestamp("start_time", { withTimezone: true }).notNull(),
  endTime:       timestamp("end_time", { withTimezone: true }).notNull(),
  // pending: assistant-submitted, awaiting FM approval. confirmed: FM-created or FM-approved.
  // rejected: FM declined a pending request. cancelled: a confirmed booking was cancelled.
  status:        varchar("status", { length: 20 }).notNull().default("confirmed"),
  purpose:       text("purpose").notNull().default(""),
  // Guest booking fields (FM-only capability): set together, bookedByUserId stays null.
  guestName:     varchar("guest_name", { length: 200 }),
  guestEmail:    varchar("guest_email", { length: 150 }),
  // Org-context snapshot at request/approval time — not live FKs to a user's current assignment.
  departmentId:   integer("department_id"),
  chairId:        integer("chair_id"),
  studyProgramId: integer("study_program_id"),
  // Resolvable contact for cancellation/rejection notices: assistant's account email or guestEmail,
  // stored directly at creation time to avoid an extra join on read paths (apps/api/CLAUDE.md).
  contactEmail:  varchar("contact_email", { length: 150 }).notNull(),
  createdAt:     timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  cancelledAt:   timestamp("cancelled_at", { withTimezone: true }),
  decidedAt:     timestamp("decided_at", { withTimezone: true }),
}, (t) => [
  index("idx_rb_resource").on(t.resourceId),
  index("idx_rb_resource_status_time").on(t.resourceId, t.status, t.startTime),
  index("idx_rb_booked_by").on(t.bookedByUserId, t.bookedByRole),
  index("idx_rb_status").on(t.status),
]);

export type ResourceRow        = typeof resources.$inferSelect;
export type ResourceBookingRow = typeof resourceBookings.$inferSelect;
