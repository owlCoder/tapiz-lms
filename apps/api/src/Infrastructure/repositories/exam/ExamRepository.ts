import { and, asc, eq, gte, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  examEligibilityConditions, examRegistrations, examSeatAssignments, examTerms,
  scoreColumns, students, studentSubjects, subjects,
  type ExamTermRow,
} from "../../db/schema";
import type { ExamRegisterOutcome, IExamRepository } from "../../../Domain/repositories/exam/IExamRepository";
import type {
  CreateExamTermDto,
  EligibilityConditionDto,
  ExamRegistrationDto,
  ExamSeatAssignmentDto,
  ExamTermDto,
  SetEligibilityConditionsDto,
  StudentExamTermDto,
  UpdateExamTermDto,
} from "../../../Domain/dto/exam/ExamDto";
import type { CompareOp } from "../../../Domain/utils/evalFormula";
import { Ok, Err, ErrCode, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";

function isUniqueViolation(e: unknown): boolean {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";
}

// Must reference the outer table via a raw-qualified "exam_terms"."id", not an interpolated
// ${examTerms.id} column object: when examTerms is the query's only FROM table (no joins, as in
// listTermsBySubject/getTermById below), Drizzle emits that interpolation as a bare "id" — which
// Postgres then resolves to the subquery's OWN "id" column (exam_registrations.id) instead of the
// outer term id, silently comparing exam_term_id to a registration's own id and always matching 0
// rows. Joined queries (e.g. listUpcomingTermsForStudent) aren't affected — Drizzle already
// qualifies columns there to disambiguate the join, so this only bit the no-join call sites.
const registeredCountSql = sql<number>`(
  SELECT COUNT(*)::int FROM exam_registrations er WHERE er.exam_term_id = "exam_terms"."id"
)`;

export class ExamRepository implements IExamRepository {
  constructor(private readonly db: Db) {}

  private map(row: ExamTermRow, registeredCount: number): ExamTermDto {
    return {
      id: row.id,
      subjectId: row.subject_id,
      name: row.name,
      examAt: row.examAt,
      location: row.location,
      registrationDeadline: row.registrationDeadline,
      maxSeats: row.maxSeats,
      notes: row.notes,
      createdBy: row.created_by,
      createdAt: row.createdAt,
      registeredCount,
    };
  }

  async listTermsBySubject(subjectId: number): Promise<Result<ExamTermDto[]>> {
    try {
      const rows = await this.db
        .select({ term: examTerms, registeredCount: registeredCountSql })
        .from(examTerms)
        .where(eq(examTerms.subject_id, subjectId))
        .orderBy(asc(examTerms.examAt));
      return Ok(rows.map((r) => this.map(r.term, r.registeredCount)));
    } catch {
      return Err("Greška pri učitavanju ispitnih rokova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getTermById(id: number): Promise<Result<ExamTermDto>> {
    try {
      const [row] = await this.db
        .select({ term: examTerms, registeredCount: registeredCountSql })
        .from(examTerms)
        .where(eq(examTerms.id, id));
      if (!row) return ErrCode(MessageCode.EXAM_TERM_NOT_FOUND);
      return Ok(this.map(row.term, row.registeredCount));
    } catch {
      return Err("Greška pri učitavanju ispitnog roka", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createTerm(subjectId: number, createdBy: number, dto: CreateExamTermDto): Promise<Result<ExamTermDto>> {
    try {
      const [row] = await this.db.insert(examTerms)
        .values({
          subject_id: subjectId,
          name: dto.name,
          examAt: dto.examAt,
          location: dto.location ?? "",
          registrationDeadline: dto.registrationDeadline ?? null,
          maxSeats: dto.maxSeats ?? null,
          notes: dto.notes ?? "",
          created_by: createdBy,
        })
        .returning();
      return Ok(this.map(row, 0));
    } catch {
      return Err("Greška pri kreiranju ispitnog roka", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateTerm(id: number, dto: UpdateExamTermDto): Promise<Result<ExamTermDto>> {
    try {
      const updates: Partial<typeof examTerms.$inferInsert> = {};
      if (dto.name !== undefined) updates.name = dto.name;
      if (dto.examAt !== undefined) updates.examAt = dto.examAt;
      if (dto.location !== undefined) updates.location = dto.location;
      if (dto.registrationDeadline !== undefined) updates.registrationDeadline = dto.registrationDeadline;
      if (dto.maxSeats !== undefined) updates.maxSeats = dto.maxSeats;
      if (dto.notes !== undefined) updates.notes = dto.notes;
      const [row] = await this.db.update(examTerms)
        .set(updates)
        .where(eq(examTerms.id, id))
        .returning();
      if (!row) return ErrCode(MessageCode.EXAM_TERM_NOT_FOUND);
      return this.getTermById(row.id);
    } catch {
      return Err("Greška pri ažuriranju ispitnog roka", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteTerm(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(examTerms).where(eq(examTerms.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju ispitnog roka", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listRegistrations(termId: number): Promise<Result<ExamRegistrationDto[]>> {
    try {
      const rows = await this.db
        .select({
          id: examRegistrations.id,
          studentId: students.id,
          firstName: students.firstName,
          lastName: students.lastName,
          indexNumber: students.indexNumber,
          enrollmentYear: students.enrollmentYear,
          smer: students.smer,
          registeredAt: examRegistrations.registeredAt,
          assignedSlotAt: examRegistrations.assignedSlotAt,
        })
        .from(examRegistrations)
        .innerJoin(students, eq(examRegistrations.student_id, students.id))
        .where(eq(examRegistrations.exam_term_id, termId))
        .orderBy(asc(students.lastName), asc(students.firstName));
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju prijava", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listUpcomingTermsForStudent(studentId: number): Promise<Result<StudentExamTermDto[]>> {
    try {
      const rows = await this.db
        .select({
          term: examTerms,
          subjectName: subjects.name,
          registeredCount: registeredCountSql,
          registrationId: sql<number | null>`(
            SELECT er.id FROM exam_registrations er
            WHERE er.exam_term_id = ${examTerms.id} AND er.student_id = ${studentId}
          )`,
          assignedSlotAt: sql<Date | null>`(
            SELECT er.assigned_slot_at FROM exam_registrations er
            WHERE er.exam_term_id = ${examTerms.id} AND er.student_id = ${studentId}
          )`,
        })
        .from(examTerms)
        .innerJoin(subjects, eq(examTerms.subject_id, subjects.id))
        .innerJoin(
          studentSubjects,
          and(eq(studentSubjects.subject_id, examTerms.subject_id), eq(studentSubjects.student_id, studentId)),
        )
        .where(gte(examTerms.examAt, sql`NOW()`))
        .orderBy(asc(examTerms.examAt));
      return Ok(rows.map((r) => ({
        ...this.map(r.term, r.registeredCount),
        subjectName: r.subjectName,
        isRegistered: r.registrationId != null,
        assignedSlotAt: r.assignedSlotAt,
      })));
    } catch {
      return Err("Greška pri učitavanju ispitnih rokova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listRegisteredUpcomingTermsForStudent(studentId: number): Promise<Result<ExamTermDto[]>> {
    try {
      const rows = await this.db
        .select({ term: examTerms, registeredCount: registeredCountSql })
        .from(examTerms)
        .innerJoin(
          examRegistrations,
          and(eq(examRegistrations.exam_term_id, examTerms.id), eq(examRegistrations.student_id, studentId)),
        )
        .where(gte(examTerms.examAt, sql`NOW()`))
        .orderBy(asc(examTerms.examAt));
      return Ok(rows.map((r) => this.map(r.term, r.registeredCount)));
    } catch {
      return Err("Greška pri učitavanju prijavljenih ispitnih rokova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async register(termId: number, studentId: number): Promise<Result<ExamRegisterOutcome>> {
    try {
      // Short transaction off the hot paths: FOR UPDATE on the term row serializes
      // concurrent registrations so the seat count read below can't go stale between
      // the check and the INSERT (a bare conditional INSERT still races under READ
      // COMMITTED — both statements would count against the same pre-insert snapshot).
      return await this.db.transaction(async (tx): Promise<Result<ExamRegisterOutcome>> => {
        const [term] = await tx
          .select({ maxSeats: examTerms.maxSeats })
          .from(examTerms)
          .where(eq(examTerms.id, termId))
          .for("update");
        if (!term) return ErrCode(MessageCode.EXAM_TERM_NOT_FOUND);

        if (term.maxSeats != null) {
          const [{ taken }] = await tx
            .select({ taken: sql<number>`COUNT(*)::int` })
            .from(examRegistrations)
            .where(eq(examRegistrations.exam_term_id, termId));
          if (taken >= term.maxSeats) return Ok<ExamRegisterOutcome>("full");
        }

        await tx.insert(examRegistrations).values({ exam_term_id: termId, student_id: studentId });
        return Ok<ExamRegisterOutcome>("registered");
      });
    } catch (e) {
      if (isUniqueViolation(e)) return Ok("duplicate");
      return Err("Greška pri prijavi ispita", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async unregister(termId: number, studentId: number): Promise<Result<boolean>> {
    try {
      const deleted = await this.db.delete(examRegistrations)
        .where(and(eq(examRegistrations.exam_term_id, termId), eq(examRegistrations.student_id, studentId)))
        .returning({ id: examRegistrations.id });
      return Ok(deleted.length > 0);
    } catch {
      return Err("Greška pri odjavi ispita", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getRegistrationTermId(registrationId: number): Promise<Result<{ termId: number; subjectId: number }>> {
    try {
      const [row] = await this.db
        .select({ termId: examTerms.id, subjectId: examTerms.subject_id })
        .from(examRegistrations)
        .innerJoin(examTerms, eq(examRegistrations.exam_term_id, examTerms.id))
        .where(eq(examRegistrations.id, registrationId));
      if (!row) return ErrCode(MessageCode.REGISTRATION_NOT_FOUND);
      return Ok(row);
    } catch {
      return Err("Greška pri učitavanju prijave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async assignSlot(registrationId: number, slotAt: Date | null): Promise<Result<ExamRegistrationDto>> {
    try {
      const [updated] = await this.db.update(examRegistrations)
        .set({ assignedSlotAt: slotAt })
        .where(eq(examRegistrations.id, registrationId))
        .returning({ id: examRegistrations.id });
      if (!updated) return ErrCode(MessageCode.REGISTRATION_NOT_FOUND);

      const [row] = await this.db
        .select({
          id: examRegistrations.id,
          studentId: students.id,
          firstName: students.firstName,
          lastName: students.lastName,
          indexNumber: students.indexNumber,
          enrollmentYear: students.enrollmentYear,
          smer: students.smer,
          registeredAt: examRegistrations.registeredAt,
          assignedSlotAt: examRegistrations.assignedSlotAt,
        })
        .from(examRegistrations)
        .innerJoin(students, eq(examRegistrations.student_id, students.id))
        .where(eq(examRegistrations.id, registrationId));
      if (!row) return ErrCode(MessageCode.REGISTRATION_NOT_FOUND);
      return Ok(row);
    } catch {
      return Err("Greška pri dodeli termina", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listEligibilityConditions(termId: number): Promise<Result<EligibilityConditionDto[]>> {
    try {
      const rows = await this.db
        .select({
          id: examEligibilityConditions.id,
          sheetId: examEligibilityConditions.sheet_id,
          columnId: examEligibilityConditions.column_id,
          columnName: scoreColumns.name,
          operator: examEligibilityConditions.operator,
          thresholdValue: examEligibilityConditions.thresholdValue,
        })
        .from(examEligibilityConditions)
        .innerJoin(scoreColumns, eq(examEligibilityConditions.column_id, scoreColumns.id))
        .where(eq(examEligibilityConditions.exam_term_id, termId))
        .orderBy(asc(examEligibilityConditions.id));
      // `operator` is VARCHAR(2) in the DB but only ever written through `compareOpSchema`.
      return Ok(rows.map((r) => ({ ...r, operator: r.operator as CompareOp })));
    } catch {
      return Err("Greška pri učitavanju uslova za prijavu", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async replaceEligibilityConditions(
    termId: number,
    conditions: SetEligibilityConditionsDto["conditions"],
  ): Promise<Result<EligibilityConditionDto[]>> {
    try {
      await this.db.transaction(async (tx) => {
        await tx.delete(examEligibilityConditions).where(eq(examEligibilityConditions.exam_term_id, termId));
        if (conditions.length > 0) {
          await tx.insert(examEligibilityConditions).values(conditions.map((c) => ({
            exam_term_id: termId,
            sheet_id: c.sheetId,
            column_id: c.columnId,
            operator: c.operator,
            thresholdValue: c.thresholdValue,
          })));
        }
      });
      return this.listEligibilityConditions(termId);
    } catch {
      return Err("Greška pri čuvanju uslova za prijavu", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async generateSeating(termId: number): Promise<Result<ExamSeatAssignmentDto[]>> {
    try {
      await this.db.transaction(async (tx) => {
        const registered = await tx
          .select({ studentId: students.id })
          .from(examRegistrations)
          .innerJoin(students, eq(examRegistrations.student_id, students.id))
          .where(eq(examRegistrations.exam_term_id, termId))
          .orderBy(asc(students.lastName), asc(students.firstName));

        await tx.delete(examSeatAssignments).where(eq(examSeatAssignments.exam_term_id, termId));
        if (registered.length > 0) {
          await tx.insert(examSeatAssignments).values(
            registered.map((r, i) => ({ exam_term_id: termId, student_id: r.studentId, seatNumber: i + 1 })),
          );
        }
      });
      return this.getSeating(termId);
    } catch {
      return Err("Greška pri generisanju rasporeda sedenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getSeating(termId: number): Promise<Result<ExamSeatAssignmentDto[]>> {
    try {
      const rows = await this.db
        .select({
          studentId: students.id,
          firstName: students.firstName,
          lastName: students.lastName,
          indexNumber: students.indexNumber,
          seatNumber: examSeatAssignments.seatNumber,
        })
        .from(examSeatAssignments)
        .innerJoin(students, eq(examSeatAssignments.student_id, students.id))
        .where(eq(examSeatAssignments.exam_term_id, termId))
        .orderBy(asc(examSeatAssignments.seatNumber));
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju rasporeda sedenja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
