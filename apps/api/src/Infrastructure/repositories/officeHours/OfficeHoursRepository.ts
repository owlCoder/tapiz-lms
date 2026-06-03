import { eq, and, gte, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { officeHoursSlots, officeHoursBookings } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

export interface SlotDto {
  id: number;
  assistantId: number;
  subjectId: number | null;
  startsAt: Date;
  endsAt: Date;
  location: string;
  maxBookings: number;
  isActive: boolean;
  notes: string;
  createdAt: Date;
  bookingCount: number;
}

export interface BookingDto {
  id: number;
  slotId: number;
  studentId: number;
  status: string;
  note: string;
  bookedAt: Date;
  cancelledAt: Date | null;
}

export class OfficeHoursRepository {
  constructor(private readonly db: Db) {}

  async createSlot(data: {
    assistantId: number;
    subjectId?: number | null;
    startsAt: Date;
    endsAt: Date;
    location?: string;
    maxBookings?: number;
    notes?: string;
  }): Promise<Result<SlotDto>> {
    try {
      const [row] = await this.db
        .insert(officeHoursSlots)
        .values({
          assistantId: data.assistantId,
          subjectId: data.subjectId ?? null,
          startsAt: data.startsAt,
          endsAt: data.endsAt,
          location: data.location ?? "",
          maxBookings: data.maxBookings ?? 1,
          notes: data.notes ?? "",
        })
        .returning();
      return Ok({ ...row, bookingCount: 0 });
    } catch {
      return Err("Greška pri kreiranju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSlotsByAssistant(assistantId: number, upcoming = true): Promise<Result<SlotDto[]>> {
    try {
      const condition = upcoming
        ? and(eq(officeHoursSlots.assistantId, assistantId), gte(officeHoursSlots.startsAt, new Date()))
        : eq(officeHoursSlots.assistantId, assistantId);
      const rows = await this.db
        .select({
          id: officeHoursSlots.id,
          assistantId: officeHoursSlots.assistantId,
          subjectId: officeHoursSlots.subjectId,
          startsAt: officeHoursSlots.startsAt,
          endsAt: officeHoursSlots.endsAt,
          location: officeHoursSlots.location,
          maxBookings: officeHoursSlots.maxBookings,
          isActive: officeHoursSlots.isActive,
          notes: officeHoursSlots.notes,
          createdAt: officeHoursSlots.createdAt,
          bookingCount: sql<number>`(SELECT COUNT(*) FROM office_hours_bookings WHERE slot_id = ${officeHoursSlots.id} AND status = 'confirmed')::int`,
        })
        .from(officeHoursSlots)
        .where(condition)
        .orderBy(officeHoursSlots.startsAt);
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSlotsBySubject(subjectId: number): Promise<Result<SlotDto[]>> {
    try {
      const rows = await this.db
        .select({
          id: officeHoursSlots.id,
          assistantId: officeHoursSlots.assistantId,
          subjectId: officeHoursSlots.subjectId,
          startsAt: officeHoursSlots.startsAt,
          endsAt: officeHoursSlots.endsAt,
          location: officeHoursSlots.location,
          maxBookings: officeHoursSlots.maxBookings,
          isActive: officeHoursSlots.isActive,
          notes: officeHoursSlots.notes,
          createdAt: officeHoursSlots.createdAt,
          bookingCount: sql<number>`(SELECT COUNT(*) FROM office_hours_bookings WHERE slot_id = ${officeHoursSlots.id} AND status = 'confirmed')::int`,
        })
        .from(officeHoursSlots)
        .where(
          and(
            eq(officeHoursSlots.subjectId, subjectId),
            gte(officeHoursSlots.startsAt, new Date()),
            eq(officeHoursSlots.isActive, true),
          ),
        )
        .orderBy(officeHoursSlots.startsAt);
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteSlot(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(officeHoursSlots)
        .where(and(eq(officeHoursSlots.id, id), eq(officeHoursSlots.assistantId, assistantId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async book(studentId: number, slotId: number, note: string): Promise<Result<BookingDto>> {
    try {
      const slotRows = await this.db
        .select({
          id: officeHoursSlots.id,
          maxBookings: officeHoursSlots.maxBookings,
          isActive: officeHoursSlots.isActive,
          startsAt: officeHoursSlots.startsAt,
          bookingCount: sql<number>`(SELECT COUNT(*) FROM office_hours_bookings WHERE slot_id = ${officeHoursSlots.id} AND status = 'confirmed')::int`,
        })
        .from(officeHoursSlots)
        .where(eq(officeHoursSlots.id, slotId))
        .limit(1);

      if (!slotRows[0]) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const slot = slotRows[0];
      if (!slot.isActive) return Err("Termin nije aktivan", 400);
      if (slot.startsAt < new Date()) return Err("Termin je već prošao", 400);
      if (slot.bookingCount >= slot.maxBookings) return Err("Termin je popunjen", 409);

      const [row] = await this.db
        .insert(officeHoursBookings)
        .values({ slotId, studentId, note })
        .returning();
      return Ok(rowToBookingDto(row));
    } catch (e: unknown) {
      if (e instanceof Error && e.message.includes("unique")) {
        return Err("Već ste prijavili ovaj termin", 409);
      }
      return Err("Greška pri prijavi termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async cancelBooking(studentId: number, slotId: number): Promise<Result<void>> {
    try {
      const [row] = await this.db
        .update(officeHoursBookings)
        .set({ status: "cancelled", cancelledAt: new Date() })
        .where(
          and(
            eq(officeHoursBookings.slotId, slotId),
            eq(officeHoursBookings.studentId, studentId),
            eq(officeHoursBookings.status, "confirmed"),
          ),
        )
        .returning();
      if (!row) return Err("Prijava nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok(undefined);
    } catch {
      return Err("Greška pri otkazivanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBookingsForSlot(slotId: number, assistantId: number): Promise<Result<BookingDto[]>> {
    try {
      const slotRows = await this.db
        .select({ assistantId: officeHoursSlots.assistantId })
        .from(officeHoursSlots)
        .where(eq(officeHoursSlots.id, slotId))
        .limit(1);
      if (!slotRows[0] || slotRows[0].assistantId !== assistantId) {
        return Err("Termin nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
      }
      const rows = await this.db
        .select()
        .from(officeHoursBookings)
        .where(eq(officeHoursBookings.slotId, slotId));
      return Ok(rows.map(rowToBookingDto));
    } catch {
      return Err("Greška pri učitavanju prijava", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBookingsForStudent(studentId: number): Promise<Result<BookingDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(officeHoursBookings)
        .where(
          and(
            eq(officeHoursBookings.studentId, studentId),
            eq(officeHoursBookings.status, "confirmed"),
          ),
        );
      return Ok(rows.map(rowToBookingDto));
    } catch {
      return Err("Greška pri učitavanju prijava", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

function rowToBookingDto(row: typeof officeHoursBookings.$inferSelect): BookingDto {
  return {
    id: row.id,
    slotId: row.slotId,
    studentId: row.studentId,
    status: row.status,
    note: row.note,
    bookedAt: row.bookedAt,
    cancelledAt: row.cancelledAt,
  };
}
