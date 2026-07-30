import { and, asc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { roomEquipment, rooms } from "../../db/schema";
import { ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { RoomDto, RoomEquipmentDto } from "../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type {
  RoomEquipmentInput,
  RoomEquipmentUpdate,
  RoomInput,
  RoomUpdate,
} from "../../../Domain/repositories/resourceBooking/IResourceBookingRepository";
import { loadRoomsByFaculty, toRoomDto, toRoomEquipmentDto } from "./resourceBookingRepositoryHelpers";
import { repoTry } from "../repoTry";

/**
 * Rooms and their fixed equipment inventory (`room_equipment`) — split out of
 * `ResourceBookingRepository` to keep that file under the ~300-line refactor guidance
 * (`apps/api/CLAUDE.md`). `ResourceBookingRepository` composes an instance of this class and
 * delegates the room-shaped methods of `IResourceBookingRepository` to it.
 */
export class RoomRepository {
  constructor(private readonly db: Db) {}

  createRoom(data: RoomInput): Promise<Result<RoomDto>> {
    return repoTry("RoomRepository.createRoom", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(rooms)
        .values({
          facultyId: data.facultyId,
          name: data.name,
          roomType: data.roomType,
          capacity: data.capacity ?? null,
          description: data.description ?? "",
        })
        .returning();
      return toRoomDto(row);
    });
  }

  findRoomsByFaculty(facultyId: number): Promise<Result<RoomDto[]>> {
    return repoTry("RoomRepository.findRoomsByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      return await loadRoomsByFaculty(this.db, facultyId);
    });
  }

  findRoomById(id: number): Promise<Result<RoomDto>> {
    return repoTry("RoomRepository.findRoomById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(rooms).where(eq(rooms.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.ROOM_NOT_FOUND);
      return toRoomDto(row);
    });
  }

  updateRoom(id: number, facultyId: number, data: RoomUpdate): Promise<Result<RoomDto>> {
    return repoTry("RoomRepository.updateRoom", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof rooms.$inferInsert> = {
        name: data.name,
        roomType: data.roomType,
        capacity: data.capacity ?? null,
        description: data.description ?? "",
      };
      if (data.isActive !== undefined) updates.isActive = data.isActive;

      const [row] = await this.db
        .update(rooms)
        .set(updates)
        .where(and(eq(rooms.id, id), eq(rooms.facultyId, facultyId)))
        .returning();
      if (!row) return ErrCode(MessageCode.ROOM_NOT_FOUND);
      return toRoomDto(row);
    });
  }

  deleteRoom(id: number, facultyId: number): Promise<Result<boolean>> {
    return repoTry("RoomRepository.deleteRoom", MessageCode.INTERNAL_ERROR, async () => {
      // Soft delete (deactivate), same reasoning as `deleteResource`: `resource_bookings.room_id`
      // is ON DELETE CASCADE, so a hard delete would silently wipe booking history.
      const result = await this.db
        .update(rooms)
        .set({ isActive: false })
        .where(and(eq(rooms.id, id), eq(rooms.facultyId, facultyId)));
      return (result.rowCount ?? 0) > 0;
    });
  }

  listRoomEquipment(roomId: number): Promise<Result<RoomEquipmentDto[]>> {
    return repoTry("RoomRepository.listRoomEquipment", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(roomEquipment).where(eq(roomEquipment.roomId, roomId)).orderBy(asc(roomEquipment.name));
      return rows.map(toRoomEquipmentDto);
    });
  }

  addRoomEquipment(data: RoomEquipmentInput): Promise<Result<RoomEquipmentDto>> {
    return repoTry("RoomRepository.addRoomEquipment", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .insert(roomEquipment)
        .values({
          roomId: data.roomId,
          name: data.name,
          quantity: data.quantity ?? 1,
          note: data.note ?? "",
        })
        .returning();
      return toRoomEquipmentDto(row);
    });
  }

  updateRoomEquipment(id: number, roomId: number, data: RoomEquipmentUpdate): Promise<Result<RoomEquipmentDto>> {
    return repoTry("RoomRepository.updateRoomEquipment", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof roomEquipment.$inferInsert> = { name: data.name };
      if (data.quantity !== undefined) updates.quantity = data.quantity;
      if (data.note !== undefined) updates.note = data.note;

      const [row] = await this.db
        .update(roomEquipment)
        .set(updates)
        .where(and(eq(roomEquipment.id, id), eq(roomEquipment.roomId, roomId)))
        .returning();
      if (!row) return ErrCode(MessageCode.ROOM_EQUIPMENT_NOT_FOUND);
      return toRoomEquipmentDto(row);
    });
  }

  removeRoomEquipment(id: number, roomId: number): Promise<Result<boolean>> {
    return repoTry("RoomRepository.removeRoomEquipment", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db
        .delete(roomEquipment)
        .where(and(eq(roomEquipment.id, id), eq(roomEquipment.roomId, roomId)));
      return (result.rowCount ?? 0) > 0;
    });
  }
}
