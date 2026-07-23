import { and, asc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { roomEquipment, rooms } from "../../db/schema";
import { Ok, Err, ErrCode, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import type { RoomDto, RoomEquipmentDto } from "../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type {
  RoomEquipmentInput,
  RoomEquipmentUpdate,
  RoomInput,
  RoomUpdate,
} from "../../../Domain/repositories/resourceBooking/IResourceBookingRepository";
import { loadRoomsByFaculty, toRoomDto, toRoomEquipmentDto } from "./resourceBookingRepositoryHelpers";

/**
 * Rooms and their fixed equipment inventory (`room_equipment`) — split out of
 * `ResourceBookingRepository` to keep that file under the ~300-line refactor guidance
 * (`apps/api/CLAUDE.md`). `ResourceBookingRepository` composes an instance of this class and
 * delegates the room-shaped methods of `IResourceBookingRepository` to it.
 */
export class RoomRepository {
  constructor(private readonly db: Db) {}

  async createRoom(data: RoomInput): Promise<Result<RoomDto>> {
    try {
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
      return Ok(toRoomDto(row));
    } catch {
      return Err("Greška pri kreiranju prostorije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findRoomsByFaculty(facultyId: number): Promise<Result<RoomDto[]>> {
    try {
      return Ok(await loadRoomsByFaculty(this.db, facultyId));
    } catch {
      return Err("Greška pri učitavanju prostorija", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findRoomById(id: number): Promise<Result<RoomDto>> {
    try {
      const [row] = await this.db.select().from(rooms).where(eq(rooms.id, id)).limit(1);
      if (!row) return ErrCode(MessageCode.ROOM_NOT_FOUND);
      return Ok(toRoomDto(row));
    } catch {
      return Err("Greška pri učitavanju prostorije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateRoom(id: number, facultyId: number, data: RoomUpdate): Promise<Result<RoomDto>> {
    try {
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
      return Ok(toRoomDto(row));
    } catch {
      return Err("Greška pri izmeni prostorije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteRoom(id: number, facultyId: number): Promise<Result<boolean>> {
    try {
      // Soft delete (deactivate), same reasoning as `deleteResource`: `resource_bookings.room_id`
      // is ON DELETE CASCADE, so a hard delete would silently wipe booking history.
      const result = await this.db
        .update(rooms)
        .set({ isActive: false })
        .where(and(eq(rooms.id, id), eq(rooms.facultyId, facultyId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju prostorije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listRoomEquipment(roomId: number): Promise<Result<RoomEquipmentDto[]>> {
    try {
      const rows = await this.db.select().from(roomEquipment).where(eq(roomEquipment.roomId, roomId)).orderBy(asc(roomEquipment.name));
      return Ok(rows.map(toRoomEquipmentDto));
    } catch {
      return Err("Greška pri učitavanju opreme prostorije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addRoomEquipment(data: RoomEquipmentInput): Promise<Result<RoomEquipmentDto>> {
    try {
      const [row] = await this.db
        .insert(roomEquipment)
        .values({
          roomId: data.roomId,
          name: data.name,
          quantity: data.quantity ?? 1,
          note: data.note ?? "",
        })
        .returning();
      return Ok(toRoomEquipmentDto(row));
    } catch {
      return Err("Greška pri dodavanju opreme prostorije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateRoomEquipment(id: number, roomId: number, data: RoomEquipmentUpdate): Promise<Result<RoomEquipmentDto>> {
    try {
      const updates: Partial<typeof roomEquipment.$inferInsert> = { name: data.name };
      if (data.quantity !== undefined) updates.quantity = data.quantity;
      if (data.note !== undefined) updates.note = data.note;

      const [row] = await this.db
        .update(roomEquipment)
        .set(updates)
        .where(and(eq(roomEquipment.id, id), eq(roomEquipment.roomId, roomId)))
        .returning();
      if (!row) return ErrCode(MessageCode.ROOM_EQUIPMENT_NOT_FOUND);
      return Ok(toRoomEquipmentDto(row));
    } catch {
      return Err("Greška pri izmeni opreme prostorije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async removeRoomEquipment(id: number, roomId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(roomEquipment)
        .where(and(eq(roomEquipment.id, id), eq(roomEquipment.roomId, roomId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju opreme prostorije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
