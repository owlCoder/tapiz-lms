import { and, asc, eq, gt, lt } from "drizzle-orm";
import type { Db } from "../../db/index";
import { resourceBookingEquipment, resourceBookings, resources, rooms } from "../../db/schema";
import { Ok, ErrCode, type Result, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import type { ResourceBookingDto, ResourceDto, RoomDto, RoomEquipmentDto } from "../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type {
  BookingApprovalUpdate,
  IResourceBookingRepository,
  ResourceBookingInput,
  ResourceInput,
  ResourceUpdate,
  RoomEquipmentInput,
  RoomEquipmentUpdate,
  RoomInput,
  RoomUpdate,
} from "../../../Domain/repositories/resourceBooking/IResourceBookingRepository";
import { RoomRepository } from "./RoomRepository";
import {
  loadExtraEquipmentForBooking, loadExtraEquipmentForBookings, loadOverlappingBookings, loadResourcesByFaculty, targetConditions, toBookingDto, toResourceDto
} from "./resourceBookingRepositoryHelpers";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

/**
 * Rooms + room-equipment CRUD is delegated to `RoomRepository` (kept in its own file per
 * `apps/api/CLAUDE.md`'s ~300-line refactor guidance) — this class still implements the full
 * `IResourceBookingRepository` surface.
 */
export class ResourceBookingRepository implements IResourceBookingRepository {
  private readonly roomRepo: RoomRepository;

  constructor(private readonly db: Db) {
    this.roomRepo = new RoomRepository(db);
  }

  // ── Rooms (delegated) ────────────────────────────────────────────────────

  createRoom(data: RoomInput): Promise<Result<RoomDto>> {
    return this.roomRepo.createRoom(data);
  }

  findRoomsByFaculty(facultyId: number): Promise<Result<RoomDto[]>> {
    return this.roomRepo.findRoomsByFaculty(facultyId);
  }

  findRoomById(id: number): Promise<Result<RoomDto>> {
    return this.roomRepo.findRoomById(id);
  }

  updateRoom(id: number, facultyId: number, data: RoomUpdate): Promise<Result<RoomDto>> {
    return this.roomRepo.updateRoom(id, facultyId, data);
  }

  deleteRoom(id: number, facultyId: number): Promise<Result<boolean>> {
    return this.roomRepo.deleteRoom(id, facultyId);
  }

  listRoomEquipment(roomId: number): Promise<Result<RoomEquipmentDto[]>> {
    return this.roomRepo.listRoomEquipment(roomId);
  }

  addRoomEquipment(data: RoomEquipmentInput): Promise<Result<RoomEquipmentDto>> {
    return this.roomRepo.addRoomEquipment(data);
  }

  updateRoomEquipment(id: number, roomId: number, data: RoomEquipmentUpdate): Promise<Result<RoomEquipmentDto>> {
    return this.roomRepo.updateRoomEquipment(id, roomId, data);
  }

  removeRoomEquipment(id: number, roomId: number): Promise<Result<boolean>> {
    return this.roomRepo.removeRoomEquipment(id, roomId);
  }

  // ── Standalone-bookable equipment (`resources`) ─────────────────────────────

  createResource(data: ResourceInput): Promise<Result<ResourceDto>> {
    return repoTry("ResourceBookingRepository.createResource", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, resources, {
          facultyId: data.facultyId,
          name: data.name,
          equipmentType: data.equipmentType ?? "",
          capacity: data.capacity ?? null,
          description: data.description ?? "",
        });
      return toResourceDto(row);
    });
  }

  findResourcesByFaculty(facultyId: number): Promise<Result<ResourceDto[]>> {
    return repoTry("ResourceBookingRepository.findResourcesByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      return await loadResourcesByFaculty(this.db, facultyId);
    });
  }

  findResourceById(id: number): Promise<Result<ResourceDto>> {
    return repoTry("ResourceBookingRepository.findResourceById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(resources).where(eq(resources.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
      return toResourceDto(row);
    });
  }

  updateResource(id: number, facultyId: number, data: ResourceUpdate): Promise<Result<ResourceDto>> {
    return repoTry("ResourceBookingRepository.updateResource", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof resources.$inferInsert> = {
        name: data.name,
        equipmentType: data.equipmentType ?? "",
        capacity: data.capacity ?? null,
        description: data.description ?? "",
      };
      if (data.isActive !== undefined) updates.isActive = data.isActive;

      const [row] = await updateAndReturn(this.db, resources, updates, and(eq(resources.id, id), eq(resources.facultyId, facultyId))!);
      if (!row) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
      return toResourceDto(row);
    });
  }

  deleteResource(id: number, facultyId: number): Promise<Result<boolean>> {
    return repoTry("ResourceBookingRepository.deleteResource", MessageCode.INTERNAL_ERROR, async () => {
      // Soft delete (deactivate) rather than a hard DELETE: `resource_bookings.resource_id`
      // is ON DELETE CASCADE, so a hard delete would silently wipe booking history along with
      // the resource. Deactivating keeps history intact and matches `listResourcesForBooking`'s
      // existing `isActive` filter, which already hides deactivated resources from new bookings.
      const result = await this.db
        .update(resources)
        .set({ isActive: false })
        .where(and(eq(resources.id, id), eq(resources.facultyId, facultyId)));
      return ((result[0] as { affectedRows?: number }).affectedRows ?? 0) > 0;
    });
  }

  // ── Bookings ─────────────────────────────────────────────────────────────

  async findOverlappingBookings(
    target: { roomId?: number; resourceId?: number },
    startTime: Date,
    endTime: Date,
    excludeBookingId?: number,
  ): Promise<Result<ResourceBookingDto[]>> {
    try {
      return Ok(await loadOverlappingBookings(this.db, target, startTime, endTime, excludeBookingId));
    } catch (e) {
      getAppLogger().error("[ResourceBookingRepository.findOverlappingBookings]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  private buildInsertValues(data: ResourceBookingInput): typeof resourceBookings.$inferInsert {
    return {
      roomId: data.roomId,
      resourceId: data.resourceId,
      bookedByUserId: data.bookedByUserId,
      bookedByRole: data.bookedByRole,
      startTime: data.startTime,
      endTime: data.endTime,
      status: data.status,
      bookingType: data.bookingType,
      purpose: data.purpose ?? "",
      candidateName: data.candidateName ?? null,
      mentorName: data.mentorName ?? null,
      thesisTitle: data.thesisTitle ?? null,
      guestName: data.guestName ?? null,
      guestEmail: data.guestEmail ?? null,
      departmentId: data.departmentId ?? null,
      chairId: data.chairId ?? null,
      studyProgramId: data.studyProgramId ?? null,
      contactEmail: data.contactEmail,
    };
  }

  /** Inserts `resource_booking_equipment` rows for a freshly-created booking (no-op if empty). */
  createConfirmedBooking(data: ResourceBookingInput): Promise<Result<ResourceBookingDto>> {
    return repoTry("ResourceBookingRepository.createConfirmedBooking", MessageCode.INTERNAL_ERROR, async () => {
      const target = data.roomId != null ? { roomId: data.roomId } : { resourceId: data.resourceId! };
      // Short transaction so the overlap check and insert see a consistent snapshot: a bare
      // conditional insert without FOR UPDATE could race under READ COMMITTED and let two
      // concurrent requests both pass the overlap check before either commits. FOR UPDATE
      // on this target's confirmed bookings serializes concurrent booking attempts.
      return await this.db.transaction(async (tx): Promise<Result<ResourceBookingDto>> => {
        const overlapping = await tx
          .select()
          .from(resourceBookings)
          .where(and(
            ...targetConditions(target),
            eq(resourceBookings.status, "confirmed"),
            lt(resourceBookings.startTime, data.endTime),
            gt(resourceBookings.endTime, data.startTime),
          ))
          .for("update");
        if (overlapping.length > 0) return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);

        const ids = await tx.insert(resourceBookings).values(this.buildInsertValues(data)).$returningId();
        const [row] = await tx.select().from(resourceBookings).where(eq(resourceBookings.id, ids[0]!.id)).limit(1);
        if (!row) throw new Error("Inserted resource booking could not be read back");
        if (data.extraEquipment && data.extraEquipment.length > 0) {
          await tx.insert(resourceBookingEquipment).values(
            data.extraEquipment.map((e) => ({ bookingId: row.id, resourceId: e.resourceId, quantity: e.quantity })),
          );
        }
        return Ok(toBookingDto(row, data.extraEquipment ?? []));
      });
    });
  }

  createPendingBooking(data: ResourceBookingInput): Promise<Result<ResourceBookingDto>> {
    return repoTry("ResourceBookingRepository.createPendingBooking", MessageCode.INTERNAL_ERROR, async () => {
      const target = data.roomId != null ? { roomId: data.roomId } : { resourceId: data.resourceId! };
      // A pending request only needs to be rejected outright if it overlaps an already-CONFIRMED
      // booking (provably taken). It must NOT be blocked by other pending requests — FM resolves
      // those at approval time by rejecting one — so no FOR UPDATE serialization is needed here;
      // a plain read is enough (worst case: two pending requests for the same slot, resolved later).
      const overlapping = await this.db
        .select()
        .from(resourceBookings)
        .where(and(
          ...targetConditions(target),
          eq(resourceBookings.status, "confirmed"),
          lt(resourceBookings.startTime, data.endTime),
          gt(resourceBookings.endTime, data.startTime),
        ));
      if (overlapping.length > 0) return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);

      // The booking row and its equipment rows are one unit: without a transaction a failure on the
      // second insert leaves a persisted booking whose requested equipment silently vanished.
      return await this.db.transaction(async (tx): Promise<Result<ResourceBookingDto>> => {
        const ids = await tx.insert(resourceBookings).values(this.buildInsertValues(data)).$returningId();
        const [row] = await tx.select().from(resourceBookings).where(eq(resourceBookings.id, ids[0]!.id)).limit(1);
        if (!row) throw new Error("Inserted resource booking could not be read back");
        if (data.extraEquipment && data.extraEquipment.length > 0) {
          await tx.insert(resourceBookingEquipment).values(
            data.extraEquipment.map((e) => ({ bookingId: row.id, resourceId: e.resourceId, quantity: e.quantity })),
          );
        }
        return Ok(toBookingDto(row, data.extraEquipment ?? []));
      });
    });
  }

  findBookingById(id: number): Promise<Result<ResourceBookingDto>> {
    return repoTry("ResourceBookingRepository.findBookingById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(resourceBookings).where(eq(resourceBookings.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_FOUND);
      const extraEquipment = await loadExtraEquipmentForBooking(this.db, id);
      return toBookingDto(row, extraEquipment);
    });
  }

  approveBooking(id: number, update: BookingApprovalUpdate): Promise<Result<ResourceBookingDto>> {
    return repoTry("ResourceBookingRepository.approveBooking", MessageCode.INTERNAL_ERROR, async () => {
      return await this.db.transaction(async (tx): Promise<Result<ResourceBookingDto>> => {
        const [pending] = await tx
          .select()
          .from(resourceBookings)
          .where(eq(resourceBookings.id, id))
          .for("update");
        if (!pending) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_FOUND);
        if (pending.status !== "pending") return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_PENDING);

        const target = pending.roomId != null ? { roomId: pending.roomId } : { resourceId: pending.resourceId! };
        // Re-check overlap at approval time — another booking may have been confirmed for this
        // slot since the request was submitted.
        const overlapping = await tx
          .select()
          .from(resourceBookings)
          .where(and(
            ...targetConditions(target),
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

        await tx.update(resourceBookings).set(updates).where(eq(resourceBookings.id, id));
        const [row] = await tx.select().from(resourceBookings).where(eq(resourceBookings.id, id)).limit(1);
        if (!row) throw new Error("Updated resource booking could not be read back");
        const extraEquipment = await loadExtraEquipmentForBooking(tx as unknown as Db, id);
        return Ok(toBookingDto(row, extraEquipment));
      });
    });
  }

  rejectBooking(id: number): Promise<Result<ResourceBookingDto>> {
    return repoTry("ResourceBookingRepository.rejectBooking", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, resourceBookings, { status: "rejected", decidedAt: new Date() }, and(eq(resourceBookings.id, id), eq(resourceBookings.status, "pending"))!);
      if (!row) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_PENDING);
      return toBookingDto(row);
    });
  }

  cancelBooking(id: number, userId: number): Promise<Result<ResourceBookingDto>> {
    return repoTry("ResourceBookingRepository.cancelBooking", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, resourceBookings, { status: "cancelled", cancelledAt: new Date() }, and(
          eq(resourceBookings.id, id),
          eq(resourceBookings.bookedByUserId, userId),
          eq(resourceBookings.status, "confirmed"),
        )!);
      if (!row) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_FOUND);
      return toBookingDto(row);
    });
  }

  cancelBookingAsManager(id: number): Promise<Result<ResourceBookingDto>> {
    return repoTry("ResourceBookingRepository.cancelBookingAsManager", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, resourceBookings, { status: "cancelled", cancelledAt: new Date() }, and(eq(resourceBookings.id, id), eq(resourceBookings.status, "confirmed"))!);
      if (!row) return ErrCode(MessageCode.RESOURCE_BOOKING_NOT_FOUND);
      return toBookingDto(row);
    });
  }

  findBookingsForTarget(target: { roomId?: number; resourceId?: number }): Promise<Result<ResourceBookingDto[]>> {
    return repoTry("ResourceBookingRepository.findBookingsForTarget", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(resourceBookings)
        .where(and(...targetConditions(target)))
        .orderBy(asc(resourceBookings.startTime));
      const equipmentByBooking = await loadExtraEquipmentForBookings(this.db, rows.map((r) => r.id));
      return rows.map((r) => toBookingDto(r, equipmentByBooking.get(r.id) ?? []));
    });
  }

  findBookingsForTargetOnDate(target: { roomId?: number; resourceId?: number }, dayStart: Date, dayEnd: Date): Promise<Result<ResourceBookingDto[]>> {
    return repoTry("ResourceBookingRepository.findBookingsForTargetOnDate", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(resourceBookings)
        .where(and(
          ...targetConditions(target),
          lt(resourceBookings.startTime, dayEnd),
          gt(resourceBookings.endTime, dayStart),
        ))
        .orderBy(asc(resourceBookings.startTime));
      const equipmentByBooking = await loadExtraEquipmentForBookings(this.db, rows.map((r) => r.id));
      // pending + confirmed only — cancelled/rejected bookings don't occupy the timeline.
      return rows
          .map((r) => toBookingDto(r, equipmentByBooking.get(r.id) ?? []))
          .filter((b) => b.status === "pending" || b.status === "confirmed");
    });
  }

  findBookingsForUser(userId: number): Promise<Result<ResourceBookingDto[]>> {
    return repoTry("ResourceBookingRepository.findBookingsForUser", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(resourceBookings)
        .where(and(
          eq(resourceBookings.bookedByUserId, userId),
          eq(resourceBookings.status, "confirmed"),
        ))
        .orderBy(asc(resourceBookings.startTime));
      const equipmentByBooking = await loadExtraEquipmentForBookings(this.db, rows.map((r) => r.id));
      return rows.map((r) => toBookingDto(r, equipmentByBooking.get(r.id) ?? []));
    });
  }

  findPendingBookingsForFaculty(facultyId: number): Promise<Result<ResourceBookingDto[]>> {
    return repoTry("ResourceBookingRepository.findPendingBookingsForFaculty", MessageCode.INTERNAL_ERROR, async () => {
      // No facultyId column on resource_bookings — join through rooms OR resources (whichever
      // is set), each scoped to a single faculty. Pending-queue reads are cold/admin-path, not
      // hot-path, so two separate queries (one per primary-target kind) is acceptable.
      const roomRows = await this.db
        .select({ booking: resourceBookings })
        .from(resourceBookings)
        .innerJoin(rooms, eq(resourceBookings.roomId, rooms.id))
        .where(and(eq(rooms.facultyId, facultyId), eq(resourceBookings.status, "pending")));

      const resourceRows = await this.db
        .select({ booking: resourceBookings })
        .from(resourceBookings)
        .innerJoin(resources, eq(resourceBookings.resourceId, resources.id))
        .where(and(eq(resources.facultyId, facultyId), eq(resourceBookings.status, "pending")));

      const all = [...roomRows, ...resourceRows].map((r) => r.booking).sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
      const equipmentByBooking = await loadExtraEquipmentForBookings(this.db, all.map((r) => r.id));
      return all.map((r) => toBookingDto(r, equipmentByBooking.get(r.id) ?? []));
    });
  }
}
