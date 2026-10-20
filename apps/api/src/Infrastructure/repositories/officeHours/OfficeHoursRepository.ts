import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { officeHoursSlots, officeHoursBookings } from "../../db/schema";
import { Ok, type Result, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import type { BookingDto, SlotDto } from "../../../Domain/dto/officeHours/OfficeHoursDto";
import type { IOfficeHoursRepository, OfficeHoursSlotInput, OfficeHoursSlotUpdate } from "../../../Domain/repositories/officeHours/IOfficeHoursRepository";
import {
  buildOfficeHoursSlotInsert, buildOfficeHoursSlotUpdate, ensureAssistantCanUseSubject, getConfirmedBookingCount, isStudentEnrolledInSubject, loadAssistantSlots, loadBookingsForSlot, loadSubjectSlots, rowToBookingDto, toSlotDto
} from "./officeHoursRepositoryHelpers";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

export class OfficeHoursRepository implements IOfficeHoursRepository {
  constructor(private readonly db: Db) {}

  createSlot(data: OfficeHoursSlotInput): Promise<Result<SlotDto>> {
    return repoTry("OfficeHoursRepository.createSlot", MessageCode.INTERNAL_ERROR, async () => {
      if (!await ensureAssistantCanUseSubject(this.db, data.subjectId, data.assistantId)) {
        return ErrCode(MessageCode.ACCESS_DENIED);
      }

      const row = await insertAndReturn(this.db, officeHoursSlots, buildOfficeHoursSlotInsert(data));
      return toSlotDto(row, 0);
    });
  }

  findSlotsByAssistant(assistantId: number, upcoming = true): Promise<Result<SlotDto[]>> {
    return repoTry("OfficeHoursRepository.findSlotsByAssistant", MessageCode.INTERNAL_ERROR, async () => {
      return await loadAssistantSlots(this.db, assistantId, upcoming);
    });
  }

  findSlotsBySubject(subjectId: number): Promise<Result<SlotDto[]>> {
    return repoTry("OfficeHoursRepository.findSlotsBySubject", MessageCode.INTERNAL_ERROR, async () => {
      return await loadSubjectSlots(this.db, subjectId);
    });
  }

  isStudentEnrolledInSubject(studentId: number, subjectId: number): Promise<Result<boolean>> {
    return repoTry("OfficeHoursRepository.isStudentEnrolledInSubject", MessageCode.INTERNAL_ERROR, async () => {
      return await isStudentEnrolledInSubject(this.db, studentId, subjectId);
    });
  }

  async updateSlot(
    id: number,
    assistantId: number,
    data: OfficeHoursSlotUpdate,
  ): Promise<Result<SlotDto>> {
    try {
      // The update writes `subjectId` straight from the body, so owning the slot is not enough:
      // without this the assistant could move their own slot onto any other faculty's subject,
      // where it would show up for those students to book. Mirrors `createSlot`.
      if (!await ensureAssistantCanUseSubject(this.db, data.subjectId, assistantId)) {
        return ErrCode(MessageCode.ACCESS_DENIED);
      }

      const [row] = await updateAndReturn(this.db, officeHoursSlots, buildOfficeHoursSlotUpdate(data), and(eq(officeHoursSlots.id, id), eq(officeHoursSlots.assistantId, assistantId))!);
      if (!row) return ErrCode(MessageCode.SLOT_NOT_FOUND);
      const bookingCount = await getConfirmedBookingCount(this.db, id);
      return Ok(toSlotDto(row, bookingCount));
    } catch (e) {
      getAppLogger().error("[OfficeHoursRepository.updateSlot]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  deleteSlot(id: number, assistantId: number): Promise<Result<boolean>> {
    return repoTry("OfficeHoursRepository.deleteSlot", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db
        .delete(officeHoursSlots)
        .where(and(eq(officeHoursSlots.id, id), eq(officeHoursSlots.assistantId, assistantId)));
      return ((result[0] as { affectedRows?: number }).affectedRows ?? 0) > 0;
    });
  }

  book(studentId: number, slotId: number, note: string): Promise<Result<BookingDto>> {
    return repoTry("OfficeHoursRepository.book", MessageCode.INTERNAL_ERROR, async () => {
      // `maxBookings` is a capacity across *different* students, which the
      // `uq_booking_slot_student` unique index cannot enforce — two students booking the last seat
      // simultaneously would both read the same count and both insert. Locking the slot row
      // serializes concurrent bookings, the same way `createConfirmedBooking` does for resources.
      return await this.db.transaction(async (tx): Promise<Result<BookingDto>> => {
        const slotRows = await tx
          .select({
            id: officeHoursSlots.id,
            subjectId: officeHoursSlots.subjectId,
            maxBookings: officeHoursSlots.maxBookings,
            isActive: officeHoursSlots.isActive,
            startsAt: officeHoursSlots.startsAt,
          })
          .from(officeHoursSlots)
          .where(eq(officeHoursSlots.id, slotId))
          .limit(1)
          .for("update");

        if (!slotRows[0]) return ErrCode(MessageCode.SLOT_NOT_FOUND);
        const slot = {
          ...slotRows[0],
          bookingCount: await getConfirmedBookingCount(tx, slotId),
        };
        if (!slot.isActive) return ErrCode(MessageCode.SLOT_NOT_ACTIVE);
        if (slot.startsAt < new Date()) return ErrCode(MessageCode.SLOT_ALREADY_PAST);
        if (slot.bookingCount >= slot.maxBookings) return ErrCode(MessageCode.SLOT_FULL);
        if (slot.subjectId != null) {
          const enrolledResult = await this.isStudentEnrolledInSubject(studentId, slot.subjectId);
          if (!enrolledResult.ok) return enrolledResult;
          if (!enrolledResult.value) return ErrCode(MessageCode.NOT_ENROLLED);
        }

        // Upsert: if a cancelled booking exists, reactivate it; otherwise insert
        const existing = await tx
          .select({ id: officeHoursBookings.id, status: officeHoursBookings.status })
          .from(officeHoursBookings)
          .where(and(eq(officeHoursBookings.slotId, slotId), eq(officeHoursBookings.studentId, studentId)))
          .limit(1);

        if (existing[0]) {
          if (existing[0].status === "confirmed") return ErrCode(MessageCode.SLOT_ALREADY_REGISTERED);
          await tx.update(officeHoursBookings)
            .set({ status: "confirmed", note, cancelledAt: null })
            .where(eq(officeHoursBookings.id, existing[0].id));
          const [row] = await tx.select().from(officeHoursBookings).where(eq(officeHoursBookings.id, existing[0].id)).limit(1);
          return Ok(rowToBookingDto(row));
        }

        const inserted = await tx.insert(officeHoursBookings).values({ slotId, studentId, note }).$returningId();
        const [row] = await tx.select().from(officeHoursBookings).where(eq(officeHoursBookings.id, inserted[0]!.id)).limit(1);
        return Ok(rowToBookingDto(row));
      });
    });
  }

  cancelBooking(studentId: number, slotId: number): Promise<Result<void>> {
    return repoTry("OfficeHoursRepository.cancelBooking", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, officeHoursBookings, { status: "cancelled", cancelledAt: new Date() },
          and(
            eq(officeHoursBookings.slotId, slotId),
            eq(officeHoursBookings.studentId, studentId),
            eq(officeHoursBookings.status, "confirmed"),
          )!);
      if (!row) return ErrCode(MessageCode.REGISTRATION_NOT_FOUND);
      return;
    });
  }

  findBookingsForSlot(slotId: number, assistantId: number): Promise<Result<BookingDto[]>> {
    return repoTry("OfficeHoursRepository.findBookingsForSlot", MessageCode.INTERNAL_ERROR, async () => {
      const slotRows = await this.db
        .select({ assistantId: officeHoursSlots.assistantId })
        .from(officeHoursSlots)
        .where(eq(officeHoursSlots.id, slotId))
        .limit(1);
      if (!slotRows[0] || slotRows[0].assistantId !== assistantId) {
        return ErrCode(MessageCode.SLOT_NOT_FOUND);
      }
      return await loadBookingsForSlot(this.db, slotId);
    });
  }

  findBookingsForStudent(studentId: number): Promise<Result<BookingDto[]>> {
    return repoTry("OfficeHoursRepository.findBookingsForStudent", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(officeHoursBookings)
        .where(
          and(
            eq(officeHoursBookings.studentId, studentId),
            eq(officeHoursBookings.status, "confirmed"),
          ),
        );
      return rows.map(rowToBookingDto);
    });
  }
}
