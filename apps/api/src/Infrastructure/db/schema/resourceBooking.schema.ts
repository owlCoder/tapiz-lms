import {
  pgTable, serial, integer, varchar, boolean, text, timestamp, index,
} from "drizzle-orm/pg-core";
import { faculties } from "./institution.schema";

/**
 * Bookable spaces (učionica/amfiteatar/kabinet/lab/sala za odbranu). A room's fixed equipment
 * inventory (`room_equipment`) is descriptive info about the room, not separately bookable.
 */
export const rooms = pgTable("rooms", {
  id:         serial("id").primaryKey(),
  facultyId:  integer("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  name:       varchar("name", { length: 200 }).notNull(),
  // classroom (učionica) | lecture_hall (amfiteatar) | lab (laboratorija) | office (kabinet) | defense_hall (sala za odbranu)
  roomType:   varchar("room_type", { length: 20 }).notNull().default("classroom"),
  capacity:   integer("capacity"),
  description: text("description").notNull().default(""),
  isActive:   boolean("is_active").notNull().default(true),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_rooms_faculty").on(t.facultyId),
  index("idx_rooms_faculty_active").on(t.facultyId, t.isActive),
]);

/**
 * A room's fixed equipment inventory — purely descriptive ("room 215 has: a projector, an AC
 * remote"), NOT linked to the separately-bookable `resources` equipment catalog and not itself
 * independently reservable.
 */
export const roomEquipment = pgTable("room_equipment", {
  id:       serial("id").primaryKey(),
  roomId:   integer("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  name:     varchar("name", { length: 200 }).notNull(),
  quantity: integer("quantity").notNull().default(1),
  note:     text("note").notNull().default(""),
}, (t) => [
  index("idx_room_equipment_room").on(t.roomId),
]);

/** Standalone-bookable equipment only (VR headsets, portable camera, laptop cart) — rooms live in `rooms` now. */
export const resources = pgTable("resources", {
  id:         serial("id").primaryKey(),
  facultyId:  integer("faculty_id").notNull().references(() => faculties.id, { onDelete: "cascade" }),
  name:       varchar("name", { length: 200 }).notNull(),
  // Free-text category for FM-side filtering (e.g. "VR", "camera", "AV") — no longer an enum
  // since rooms/labs moved to the `rooms` table; this table is equipment-only.
  equipmentType: varchar("equipment_type", { length: 50 }).notNull().default(""),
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
  // Exactly one of roomId / resourceId is set (app-level invariant, enforced in the service —
  // see `ResourceBookingService.assertExactlyOneTarget`). roomId = booking a room (optionally
  // with extra portable equipment via `resourceBookingEquipment`); resourceId = booking a
  // standalone equipment item directly, same as before this table gained roomId.
  roomId:        integer("room_id").references(() => rooms.id, { onDelete: "cascade" }),
  resourceId:    integer("resource_id").references(() => resources.id, { onDelete: "cascade" }),
  // Null for guest bookings (FM types a free-text guest name/email instead of picking an assistant).
  bookedByUserId: integer("booked_by_user_id"),
  bookedByRole:  varchar("booked_by_role", { length: 20 }).notNull(), // assistant | faculty_manager
  startTime:     timestamp("start_time", { withTimezone: true }).notNull(),
  endTime:       timestamp("end_time", { withTimezone: true }).notNull(),
  // pending: assistant-submitted, awaiting FM approval. confirmed: FM-created or FM-approved.
  // rejected: FM declined a pending request. cancelled: a confirmed booking was cancelled.
  status:        varchar("status", { length: 20 }).notNull().default("confirmed"),
  // lecture | exercise | meeting | defense | other. Defaults to "lecture" — the most common
  // reason a faculty books a room/resource, and the FM/assistant flows predate bookingType
  // entirely, so most bookings created before this field existed are effectively lectures.
  bookingType:   varchar("booking_type", { length: 20 }).notNull().default("lecture"),
  purpose:       text("purpose").notNull().default(""),
  // Defense-only structured fields (bookingType = "defense"); null otherwise. Other booking
  // types keep using the free-text `purpose` field above.
  candidateName: varchar("candidate_name", { length: 200 }),
  mentorName:    varchar("mentor_name", { length: 200 }),
  thesisTitle:   varchar("thesis_title", { length: 300 }),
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
  index("idx_rb_room").on(t.roomId),
  index("idx_rb_room_status_time").on(t.roomId, t.status, t.startTime),
  index("idx_rb_booked_by").on(t.bookedByUserId, t.bookedByRole),
  index("idx_rb_status").on(t.status),
]);

/** Extra portable equipment requested alongside a room booking, on top of the room's fixed inventory. */
export const resourceBookingEquipment = pgTable("resource_booking_equipment", {
  id:         serial("id").primaryKey(),
  bookingId:  integer("booking_id").notNull().references(() => resourceBookings.id, { onDelete: "cascade" }),
  resourceId: integer("resource_id").notNull().references(() => resources.id, { onDelete: "cascade" }),
  quantity:   integer("quantity").notNull().default(1),
}, (t) => [
  index("idx_rbe_booking").on(t.bookingId),
  index("idx_rbe_resource").on(t.resourceId),
]);

export type RoomRow                    = typeof rooms.$inferSelect;
export type RoomEquipmentRow           = typeof roomEquipment.$inferSelect;
export type ResourceRow                = typeof resources.$inferSelect;
export type ResourceBookingRow         = typeof resourceBookings.$inferSelect;
export type ResourceBookingEquipmentRow = typeof resourceBookingEquipment.$inferSelect;
