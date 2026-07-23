import { and, asc, eq, gt, lt } from "drizzle-orm";
import type { Db } from "../../db/index";
import { resourceBookings, resources } from "../../db/schema";
import { Ok, Err, ErrCode, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import type { ResourceBookingDto, ResourceDto } from "../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type {
  BookingApprovalUpdate,
  IResourceBookingRepository,
  ResourceBookingInput,
  ResourceInput,
  ResourceUpdate,
} from "../../../Domain/repositories/resourceBooking/IResourceBookingRepository";
import {
  loadOverlappingBookings,
  loadResourcesByFaculty,
  toBookingDto,
  toResourceDto,
} from "./resourceBookingRepositoryHelpers";

export class ResourceBookingRepository implements IResourceBookingRepository {
  constructor(private readonly db: Db) {}

  async createResource(data: ResourceInput): Promise<Result<ResourceDto>> {
    try {
      const [row] = await this.db
        .insert(resources)
        .values({
          facultyId: data.facultyId,
          name: data.name,
          type: data.type,
          capacity: data.capacity ?? null,
          description: data.description ?? "",
        })
        .returning();
      return Ok(toResourceDto(row));
    } catch {
      return Err("Greška pri kreiranju resursa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findResourcesByFaculty(facultyId: number): Promise<Result<ResourceDto[]>> {
    try {
      return Ok(await loadResourcesByFaculty(this.db, facultyId));
    } catch {
      return Err("Greška pri učitavanju resursa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findResourceById(id: number): Promise<Result<ResourceDto>> {
    try {
      const [row] = await this.db.select().from(resources).where(eq(resources.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
      return Ok(toResourceDto(row));
    } catch {
      return Err("Greška pri učitavanju resursa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateResource(id: number, facultyId: number, data: ResourceUpdate): Promise<Result<ResourceDto>> {
    try {
      const updates: Partial<typeof resources.$inferInsert> = {
        name: data.name,
        type: data.type,
        capacity: data.capacity ?? null,
        description: data.description ?? "",
      };
      if (data.isActive !== undefined) updates.isActive = data.isActive;

      const [row] = await this.db
        .update(resources)
        .set(updates)
        .where(and(eq(resources.id, id), eq(resources.facultyId, facultyId)))
        .returning();
      if (!row) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
      return Ok(toResourceDto(row));
    } catch {
      return Err("Greška pri izmeni resursa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteResource(id: number, facultyId: number): Promise<Result<boolean>> {
    try {
      // Soft delete (deactivate) rather than a hard DELETE: `resource_bookings.resource_id`
      // is ON DELETE CASCADE, so a hard delete would silently wipe booking history along with
      // the resource. Deactivating keeps history intact and matches `listResourcesForBooking`'s
      // existing `isActive` filter, which already hides deactivated resources from new bookings.
      const result = await this.db
        .update(resources)
        .set({ isActive: false })
        .where(and(eq(resources.id, id), eq(resources.facultyId, facultyId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju resursa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findOverlappingBookings(
    resourceId: number,
    startTime: Date,
    endTime: Date,
    excludeBookingId?: number,
  ): Promise<Result<ResourceBookingDto[]>> {
    try {
      return Ok(await loadOverlappingBookings(this.db, resourceId, startTime, endTime, excludeBookingId));
    } catch {
      return Err("Greška pri proveri termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  private buildInsertValues(data: ResourceBookingInput): typeof resourceBookings.$inferInsert {
    return {
      resourceId: data.resourceId,
      bookedByUserId: data.bookedByUserId,
      bookedByRole: data.bookedByRole,
      startTime: data.startTime,
      endTime: data.endTime,
      status: data.status,
      purpose: data.purpose ?? "",
      guestName: data.guestName ?? null,
      guestEmail: data.guestEmail ?? null,
      departmentId: data.departmentId ?? null,
      chairId: data.chairId ?? null,
      studyProgramId: data.studyProgramId ?? null,
      contactEmail: data.contactEmail,
    };
  }

  async createConfirmedBooking(data: ResourceBookingInput): Promise<Result<ResourceBookingDto>> {
    try {
      // Short transaction so the overlap check and insert see a consistent snapshot: a bare
      // conditional insert without FOR UPDATE could race under READ COMMITTED and let two
      // concurrent requests both pass the overlap check before either commits. FOR UPDATE
      // on this resource's confirmed bookings serializes concurrent booking attempts.
      return await this.db.transaction(async (tx): Promise<Result<ResourceBookingDto>> => {
        const overlapping = await tx
          .select()
          .from(resourceBookings)
          .where(and(
            eq(resourceBookings.resourceId, data.resourceId),
            eq(resourceBookings.status, "confirmed"),
            lt(resourceBookings.startTime, data.endTime),
            gt(resourceBookings.endTime, data.startTime),
          ))
          .for("update");
        if (overlapping.length > 0) return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);

        const [row] = await tx.insert(resourceBookings).values(this.buildInsertValues(data)).returning();
        return Ok(toBookingDto(row));
      });
    } catch {
      return Err("Greška pri kreiranju rezervacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createPendingBooking(data: ResourceBookingInput): Promise<Result<ResourceBookingDto>> {
    try {
      // A pending request only needs to be rejected outright if it overlaps an already-CONFIRMED
      // booking (provably taken). It must NOT be blocked by other pending requests — FM resolves
      // those at approval time by rejecting one — so no FOR UPDATE serialization is needed here;
      // a plain read is enough (worst case: two pending requests for the same slot, resolved later).
      const overlapping = await this.db
        .select()
        .from(resourceBookings)
        .where(and(
          eq(resourceBookings.resourceId, data.resourceId),
          eq(resourceBookings.status, "confirmed"),
          lt(resourceBookings.startTime, data.endTime),
          gt(resourceBookings.endTime, data.startTime),
        ));
      if (overlapping.length > 0) return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);

      const [row] = await this.db.insert(resourceBookings).values(this.buildInsertValues(data)).returning();
      return Ok(toBookingDto(row));
    } catch {
      return Err("Greška pri kreiranju zahteva za rezervaciju", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBookingById(id: number): Promise<Result<ResourceBookingDto>> {
    try {
      const [row] = await this.db.select().from(resourceBookings).where(eq(resourceBookings.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_FOUND);
      return Ok(toBookingDto(row));
    } catch {
      return Err("Greška pri učitavanju rezervacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async approveBooking(id: number, update: BookingApprovalUpdate): Promise<Result<ResourceBookingDto>> {
    try {
      return await this.db.transaction(async (tx): Promise<Result<ResourceBookingDto>> => {
        const [pending] = await tx
          .select()
          .from(resourceBookings)
          .where(eq(resourceBookings.id, id))
          .for("update");
        if (!pending) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_FOUND);
        if (pending.status !== "pending") return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_PENDING);

        // Re-check overlap at approval time — another booking may have been confirmed for this
        // slot since the request was submitted.
        const overlapping = await tx
          .select()
          .from(resourceBookings)
          .where(and(
            eq(resourceBookings.resourceId, pending.resourceId),
            eq(resourceBookings.status, "confirmed"),
            lt(resourceBookings.startTime, pending.endTime),
            gt(resourceBookings.endTime, pending.startTime),
          ))
          .for("update");
        if (overlapping.length > 0) return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);

        const updates: Partial<typeof resourceBookings.$inferInsert> = {
          status: "confirmed",
          decidedAt: new Date(),
        };
        if (update.departmentId !== undefined) updates.departmentId = update.departmentId;
        if (update.chairId !== undefined) updates.chairId = update.chairId;
        if (update.studyProgramId !== undefined) updates.studyProgramId = update.studyProgramId;
        if (update.purpose !== undefined) updates.purpose = update.purpose;

        const [row] = await tx
          .update(resourceBookings)
          .set(updates)
          .where(eq(resourceBookings.id, id))
          .returning();
        return Ok(toBookingDto(row));
      });
    } catch {
      return Err("Greška pri odobravanju rezervacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async rejectBooking(id: number): Promise<Result<ResourceBookingDto>> {
    try {
      const [row] = await this.db
        .update(resourceBookings)
        .set({ status: "rejected", decidedAt: new Date() })
        .where(and(eq(resourceBookings.id, id), eq(resourceBookings.status, "pending")))
        .returning();
      if (!row) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_PENDING);
      return Ok(toBookingDto(row));
    } catch {
      return Err("Greška pri odbijanju rezervacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async cancelBooking(id: number, userId: number): Promise<Result<ResourceBookingDto>> {
    try {
      const [row] = await this.db
        .update(resourceBookings)
        .set({ status: "cancelled", cancelledAt: new Date() })
        .where(and(
          eq(resourceBookings.id, id),
          eq(resourceBookings.bookedByUserId, userId),
          eq(resourceBookings.status, "confirmed"),
        ))
        .returning();
      if (!row) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_FOUND);
      return Ok(toBookingDto(row));
    } catch {
      return Err("Greška pri otkazivanju rezervacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async cancelBookingAsManager(id: number): Promise<Result<ResourceBookingDto>> {
    try {
      const [row] = await this.db
        .update(resourceBookings)
        .set({ status: "cancelled", cancelledAt: new Date() })
        .where(and(eq(resourceBookings.id, id), eq(resourceBookings.status, "confirmed")))
        .returning();
      if (!row) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_FOUND);
      return Ok(toBookingDto(row));
    } catch {
      return Err("Greška pri otkazivanju rezervacije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBookingsForResource(resourceId: number): Promise<Result<ResourceBookingDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(resourceBookings)
        .where(eq(resourceBookings.resourceId, resourceId))
        .orderBy(asc(resourceBookings.startTime));
      return Ok(rows.map(toBookingDto));
    } catch {
      return Err("Greška pri učitavanju rezervacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBookingsForResourceOnDate(resourceId: number, dayStart: Date, dayEnd: Date): Promise<Result<ResourceBookingDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(resourceBookings)
        .where(and(
          eq(resourceBookings.resourceId, resourceId),
          lt(resourceBookings.startTime, dayEnd),
          gt(resourceBookings.endTime, dayStart),
        ))
        .orderBy(asc(resourceBookings.startTime));
      // pending + confirmed only — cancelled/rejected bookings don't occupy the timeline.
      return Ok(rows.map(toBookingDto).filter((b) => b.status === "pending" || b.status === "confirmed"));
    } catch {
      return Err("Greška pri učitavanju rezervacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBookingsForUser(userId: number): Promise<Result<ResourceBookingDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(resourceBookings)
        .where(and(
          eq(resourceBookings.bookedByUserId, userId),
          eq(resourceBookings.status, "confirmed"),
        ))
        .orderBy(asc(resourceBookings.startTime));
      return Ok(rows.map(toBookingDto));
    } catch {
      return Err("Greška pri učitavanju rezervacija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findPendingBookingsForFaculty(facultyId: number): Promise<Result<ResourceBookingDto[]>> {
    try {
      // No facultyId column on resource_bookings — join through resources, which is scoped
      // to a single faculty. Pending-queue reads are cold/admin-path, not hot-path.
      const rows = await this.db
        .select({ booking: resourceBookings })
        .from(resourceBookings)
        .innerJoin(resources, eq(resourceBookings.resourceId, resources.id))
        .where(and(eq(resources.facultyId, facultyId), eq(resourceBookings.status, "pending")))
        .orderBy(asc(resourceBookings.startTime));
      return Ok(rows.map((r) => toBookingDto(r.booking)));
    } catch {
      return Err("Greška pri učitavanju zahteva za rezervaciju", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
