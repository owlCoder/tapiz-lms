import { and, eq, gte, inArray, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";

/** Either the pooled handle or an open transaction — these readers are safe inside both. */
type DbOrTx = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];
import {
  officeHoursBookings,
  officeHoursSlots,
  studentSubjects,
  students,
  subjectAssistants,
  subjects,
} from "../../db/schema";
import type { BookingDto, SlotDto } from "../../../Domain/dto/officeHours/OfficeHoursDto";
import type {
  OfficeHoursSlotInput,
  OfficeHoursSlotUpdate,
} from "../../../Domain/repositories/officeHours/IOfficeHoursRepository";

export type BookingRow = typeof officeHoursBookings.$inferSelect & {
  smer?: string | null;
  indexNumber?: number | null;
  enrollmentYear?: number | null;
};

export function rowToBookingDto(row: BookingRow): BookingDto {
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

async function findConfirmedBookingCounts(
  db: DbOrTx,
  slotIds: number[],
): Promise<Map<number, number>> {
  if (slotIds.length === 0) return new Map();

  const rows = await db
    .select({
      slotId: officeHoursBookings.slotId,
      bookingCount: sql<number>`count(*)`,
    })
    .from(officeHoursBookings)
    .where(and(
      eq(officeHoursBookings.status, "confirmed"),
      inArray(officeHoursBookings.slotId, slotIds),
    ))
    .groupBy(officeHoursBookings.slotId);

  return new Map(rows.map((row) => [row.slotId, row.bookingCount]));
}

export async function getConfirmedBookingCount(
  db: DbOrTx,
  slotId: number,
): Promise<number> {
  const counts = await findConfirmedBookingCounts(db, [slotId]);
  return counts.get(slotId) ?? 0;
}

export function toSlotDto(
  row: {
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
  },
  bookingCount: number,
): SlotDto {
  return { ...row, bookingCount };
}

/** The subject owner lives on `subjects.assistant_id`; `subject_assistants` holds only co-teachers. */
export async function ensureAssistantCanUseSubject(
  db: Db,
  subjectId: number,
  assistantId: number,
): Promise<boolean> {
  const subjectRows = await db
    .select({ id: subjects.id })
    .from(subjects)
    .leftJoin(subjectAssistants, and(
      eq(subjectAssistants.subject_id, subjects.id),
      eq(subjectAssistants.assistant_id, assistantId),
    ))
    .where(and(
      eq(subjects.id, subjectId),
      or(eq(subjects.assistant_id, assistantId), eq(subjectAssistants.assistant_id, assistantId)),
    ))
    .limit(1);

  return !!subjectRows[0];
}

export function buildOfficeHoursSlotInsert(
  data: OfficeHoursSlotInput,
): typeof officeHoursSlots.$inferInsert {
  return {
    assistantId: data.assistantId,
    subjectId: data.subjectId,
    startsAt: data.startsAt,
    endsAt: data.endsAt,
    location: data.location ?? "",
    maxBookings: data.maxBookings ?? 1,
    notes: data.notes ?? "",
  };
}

export function buildOfficeHoursSlotUpdate(
  data: OfficeHoursSlotUpdate,
): Partial<typeof officeHoursSlots.$inferInsert> {
  return {
    subjectId: data.subjectId,
    startsAt: data.startsAt,
    endsAt: data.endsAt,
    location: data.location ?? "",
    maxBookings: data.maxBookings ?? 1,
    notes: data.notes ?? "",
  };
}

export async function loadAssistantSlots(
  db: Db,
  assistantId: number,
  upcoming: boolean,
): Promise<SlotDto[]> {
  const condition = upcoming
    ? and(eq(officeHoursSlots.assistantId, assistantId), gte(officeHoursSlots.startsAt, new Date()))
    : eq(officeHoursSlots.assistantId, assistantId);

  const rows = await db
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

  const bookingCounts = await findConfirmedBookingCounts(db, rows.map((row) => row.id));
  return rows.map((row) => toSlotDto(row, bookingCounts.get(row.id) ?? 0));
}

export async function loadSubjectSlots(
  db: Db,
  subjectId: number,
): Promise<SlotDto[]> {
  const rows = await db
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
    .where(and(
      eq(officeHoursSlots.subjectId, subjectId),
      gte(officeHoursSlots.startsAt, new Date()),
      eq(officeHoursSlots.isActive, true),
    ))
    .orderBy(officeHoursSlots.startsAt);

  const bookingCounts = await findConfirmedBookingCounts(db, rows.map((row) => row.id));
  return rows.map((row) => toSlotDto(row, bookingCounts.get(row.id) ?? 0));
}

export async function isStudentEnrolledInSubject(
  db: Db,
  studentId: number,
  subjectId: number,
): Promise<boolean> {
  const rows = await db
    .select({ id: studentSubjects.id })
    .from(studentSubjects)
    .where(and(
      eq(studentSubjects.student_id, studentId),
      eq(studentSubjects.subject_id, subjectId),
    ))
    .limit(1);

  return rows.length > 0;
}

export async function loadBookingsForSlot(
  db: Db,
  slotId: number,
): Promise<BookingDto[]> {
  const rows = await db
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

  return rows.map(rowToBookingDto);
}
