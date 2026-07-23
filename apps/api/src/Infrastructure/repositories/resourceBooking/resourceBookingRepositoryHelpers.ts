import { and, asc, eq, gt, lt, ne } from "drizzle-orm";
import type { Db } from "../../db/index";
import { resourceBookings, resources } from "../../db/schema";
import type { ResourceBookingDto, ResourceDto, ResourceType } from "../../../Domain/dto/resourceBooking/ResourceBookingDto";

export function toResourceDto(row: typeof resources.$inferSelect): ResourceDto {
  return {
    id: row.id,
    facultyId: row.facultyId,
    name: row.name,
    type: row.type as ResourceType,
    capacity: row.capacity,
    description: row.description,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

export function toBookingDto(row: typeof resourceBookings.$inferSelect): ResourceBookingDto {
  return {
    id: row.id,
    resourceId: row.resourceId,
    bookedByUserId: row.bookedByUserId,
    bookedByRole: row.bookedByRole as ResourceBookingDto["bookedByRole"],
    startTime: row.startTime,
    endTime: row.endTime,
    status: row.status as ResourceBookingDto["status"],
    purpose: row.purpose,
    guestName: row.guestName,
    guestEmail: row.guestEmail,
    departmentId: row.departmentId,
    chairId: row.chairId,
    studyProgramId: row.studyProgramId,
    contactEmail: row.contactEmail,
    createdAt: row.createdAt,
    cancelledAt: row.cancelledAt,
    decidedAt: row.decidedAt,
  };
}

/**
 * Real interval-overlap check for a single exclusive-use resource (room/equipment/lab):
 * two [start, end) ranges overlap iff each starts before the other ends. Only "confirmed"
 * bookings of the SAME resource are considered — cancelled bookings never conflict.
 * `excludeBookingId` lets a future reschedule flow re-check without colliding with itself.
 */
export async function loadOverlappingBookings(
  db: Db,
  resourceId: number,
  startTime: Date,
  endTime: Date,
  excludeBookingId?: number,
): Promise<ResourceBookingDto[]> {
  const conditions = [
    eq(resourceBookings.resourceId, resourceId),
    eq(resourceBookings.status, "confirmed"),
    lt(resourceBookings.startTime, endTime),
    gt(resourceBookings.endTime, startTime),
  ];
  if (excludeBookingId != null) conditions.push(ne(resourceBookings.id, excludeBookingId));

  const rows = await db
    .select()
    .from(resourceBookings)
    .where(and(...conditions));
  return rows.map(toBookingDto);
}

export async function loadResourcesByFaculty(db: Db, facultyId: number): Promise<ResourceDto[]> {
  const rows = await db
    .select()
    .from(resources)
    .where(eq(resources.facultyId, facultyId))
    .orderBy(asc(resources.name));
  return rows.map(toResourceDto);
}
