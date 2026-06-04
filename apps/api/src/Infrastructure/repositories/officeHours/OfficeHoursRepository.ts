import { eq, and, gte, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { officeHoursSlots, officeHoursBookings, students } from "../../db/schema";
import { studentSubjects, subjectAssistants } from "../../db/schema";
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
  smer: string | null;
  indexNumber: number | null;
  enrollmentYear: number | null;
}

export class OfficeHoursRepository {
  constructor(private readonly db: Db) {}

  private async findConfirmedBookingCounts(slotIds: number[]): Promise<Map<number, number>> {
    if (slotIds.length === 0) return new Map();

    const rows = await this.db
      .select({
        slotId: officeHoursBookings.slotId,
        bookingCount: sql<number>`count(*)::int`,
      })
      .from(officeHoursBookings)
      .where(
        and(
          eq(officeHoursBookings.status, "confirmed"),
          inArray(officeHoursBookings.slotId, slotIds),
        ),
      )
      .groupBy(officeHoursBookings.slotId);

    return new Map(rows.map((row) => [row.slotId, row.bookingCount]));
  }

  private async getConfirmedBookingCount(slotId: number): Promise<number> {
    const counts = await this.findConfirmedBookingCounts([slotId]);
    return counts.get(slotId) ?? 0;
  }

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
      if (data.subjectId != null) {
        const subjectRows = await this.db
          .select({ id: subjectAssistants.subject_id })
          .from(subjectAssistants)
          .where(and(
            eq(subjectAssistants.subject_id, data.subjectId),
            eq(subjectAssistants.assistant_id, data.assistantId),
          ))
          .limit(1);
        if (!subjectRows[0]) {
          return Err("Nemate dozvolu za ovaj predmet", StatusByCode[ErrorCode.FORBIDDEN]);
        }
      }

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
        })
        .from(officeHoursSlots)
        .where(condition)
        .orderBy(officeHoursSlots.startsAt);

      const bookingCounts = await this.findConfirmedBookingCounts(rows.map((row) => row.id));
      return Ok(rows.map((row) => ({
        ...row,
        bookingCount: bookingCounts.get(row.id) ?? 0,
      })));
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

      const bookingCounts = await this.findConfirmedBookingCounts(rows.map((row) => row.id));
      return Ok(rows.map((row) => ({
        ...row,
        bookingCount: bookingCounts.get(row.id) ?? 0,
      })));
    } catch {
      return Err("Greška pri učitavanju termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async isStudentEnrolledInSubject(studentId: number, subjectId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db
        .select({ id: studentSubjects.id })
        .from(studentSubjects)
        .where(and(
          eq(studentSubjects.student_id, studentId),
          eq(studentSubjects.subject_id, subjectId),
        ))
        .limit(1);
      return Ok(rows.length > 0);
    } catch {
      return Err("Greška pri proveri upisa na predmet", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateSlot(
    id: number,
    assistantId: number,
    data: {
      subjectId?: number | null;
      startsAt: Date;
      endsAt: Date;
      location?: string;
      maxBookings?: number;
      notes?: string;
    },
  ): Promise<Result<SlotDto>> {
    try {
      const [row] = await this.db
        .update(officeHoursSlots)
        .set({
          subjectId: data.subjectId ?? null,
          startsAt: data.startsAt,
          endsAt: data.endsAt,
          location: data.location ?? "",
          maxBookings: data.maxBookings ?? 1,
          notes: data.notes ?? "",
        })
        .where(and(eq(officeHoursSlots.id, id), eq(officeHoursSlots.assistantId, assistantId)))
        .returning();
      if (!row) return Err("Termin nije pronađen", 404);
      const bookingCount = await this.getConfirmedBookingCount(id);
      return Ok({ ...row, bookingCount });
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
        bookingCount: await this.getConfirmedBookingCount(slotId),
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
      const rows = await this.db
        .select({
          id: officeHoursBookings.id,
          slotId: officeHoursBookings.slotId,
          studentId: officeHoursBookings.studentId,
          status: officeHoursBookings.status,
          note: officeHoursBookings.note,
          bookedAt: officeHoursBookings.bookedAt,
          cancelledAt: officeHoursBookings.cancelledAt,
          smer: students.smer,
          indexNumber: students.indexNumber,
          enrollmentYear: students.enrollmentYear,
        })
        .from(officeHoursBookings)
        .innerJoin(students, eq(students.id, officeHoursBookings.studentId))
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

type BookingRow = typeof officeHoursBookings.$inferSelect & {
  smer?: string | null;
  indexNumber?: number | null;
  enrollmentYear?: number | null;
};

function rowToBookingDto(row: BookingRow): BookingDto {
  return {
    id: row.id,
    slotId: row.slotId,
    studentId: row.studentId,
    status: row.status,
    note: row.note,
    bookedAt: row.bookedAt,
    cancelledAt: row.cancelledAt,
    smer: row.smer ?? null,
    indexNumber: row.indexNumber ?? null,
    enrollmentYear: row.enrollmentYear ?? null,
  };
}
