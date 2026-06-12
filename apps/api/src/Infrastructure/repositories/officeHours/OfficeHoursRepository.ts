import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { officeHoursSlots, officeHoursBookings } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { BookingDto, SlotDto } from "../../../Domain/dto/officeHours/OfficeHoursDto";
import type { IOfficeHoursRepository, OfficeHoursSlotInput, OfficeHoursSlotUpdate } from "../../../Domain/repositories/officeHours/IOfficeHoursRepository";
import {
  buildOfficeHoursSlotInsert,
  buildOfficeHoursSlotUpdate,
  ensureAssistantCanUseSubject,
  getConfirmedBookingCount,
  isStudentEnrolledInSubject,
  loadAssistantSlots,
  loadBookingsForSlot,
  loadSubjectSlots,
  rowToBookingDto,
  toSlotDto,
} from "./officeHoursRepositoryHelpers";

export class OfficeHoursRepository implements IOfficeHoursRepository {
  constructor(private readonly db: Db) {}

  async createSlot(data: OfficeHoursSlotInput): Promise<Result<SlotDto>> {
    try {
      if (!await ensureAssistantCanUseSubject(this.db, data.subjectId, data.assistantId)) {
        return Err("Nemate dozvolu za ovaj predmet", StatusByCode[ErrorCode.FORBIDDEN]);
      }

      const [row] = await this.db
        .insert(officeHoursSlots)
        .values(buildOfficeHoursSlotInsert(data))
        .returning();
      return Ok(toSlotDto(row, 0));
    } catch {
      return Err("Greška pri kreiranju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSlotsByAssistant(assistantId: number, upcoming = true): Promise<Result<SlotDto[]>> {
    try {
      return Ok(await loadAssistantSlots(this.db, assistantId, upcoming));
    } catch {
      return Err("Greška pri učitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSlotsBySubject(subjectId: number): Promise<Result<SlotDto[]>> {
    try {
      return Ok(await loadSubjectSlots(this.db, subjectId));
    } catch {
      return Err("Greška pri učitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async isStudentEnrolledInSubject(studentId: number, subjectId: number): Promise<Result<boolean>> {
    try {
      return Ok(await isStudentEnrolledInSubject(this.db, studentId, subjectId));
    } catch {
      return Err("Greška pri proveri upisa na predmet", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateSlot(
    id: number,
    assistantId: number,
    data: OfficeHoursSlotUpdate,
  ): Promise<Result<SlotDto>> {
    try {
      const [row] = await this.db
        .update(officeHoursSlots)
        .set(buildOfficeHoursSlotUpdate(data))
        .where(and(eq(officeHoursSlots.id, id), eq(officeHoursSlots.assistantId, assistantId)))
        .returning();
      if (!row) return Err("Termin nije pronađen", 404);
      const bookingCount = await getConfirmedBookingCount(this.db, id);
      return Ok(toSlotDto(row, bookingCount));
    } catch {
      return Err("Greška pri izmeni termina", StatusByCode[ErrorCode.INTERNAL]);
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
          subjectId: officeHoursSlots.subjectId,
          maxBookings: officeHoursSlots.maxBookings,
          isActive: officeHoursSlots.isActive,
          startsAt: officeHoursSlots.startsAt,
        })
        .from(officeHoursSlots)
        .where(eq(officeHoursSlots.id, slotId))
        .limit(1);

      if (!slotRows[0]) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const slot = {
        ...slotRows[0],
        bookingCount: await getConfirmedBookingCount(this.db, slotId),
      };
      if (!slot.isActive) return Err("Termin nije aktivan", 400);
      if (slot.startsAt < new Date()) return Err("Termin je već prošao", 400);
      if (slot.bookingCount >= slot.maxBookings) return Err("Termin je popunjen", 409);
      if (slot.subjectId != null) {
        const enrolledResult = await this.isStudentEnrolledInSubject(studentId, slot.subjectId);
        if (!enrolledResult.ok) return enrolledResult;
        if (!enrolledResult.value) return Err("Niste upisani na ovaj predmet", StatusByCode[ErrorCode.FORBIDDEN]);
      }

      // Upsert: if a cancelled booking exists, reactivate it; otherwise insert
      const existing = await this.db
        .select({ id: officeHoursBookings.id, status: officeHoursBookings.status })
        .from(officeHoursBookings)
        .where(and(eq(officeHoursBookings.slotId, slotId), eq(officeHoursBookings.studentId, studentId)))
        .limit(1);

      if (existing[0]) {
        if (existing[0].status === "confirmed") return Err("Već ste prijavili ovaj termin", 409);
        const [row] = await this.db
          .update(officeHoursBookings)
          .set({ status: "confirmed", note, cancelledAt: null })
          .where(eq(officeHoursBookings.id, existing[0].id))
          .returning();
        return Ok(rowToBookingDto(row));
      }

      const [row] = await this.db
        .insert(officeHoursBookings)
        .values({ slotId, studentId, note })
        .returning();
      return Ok(rowToBookingDto(row));
    } catch {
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
      return Ok(await loadBookingsForSlot(this.db, slotId));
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
