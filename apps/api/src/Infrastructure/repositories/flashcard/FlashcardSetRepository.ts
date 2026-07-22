import { asc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { flashcardSets, subjects } from "../../db/schema";
import { Result, Ok, Err } from "../../../shared/result";
import { StatusByCode, ErrorCode, MessageCode } from "../../../shared/errorCode";
import { ErrCode } from "../../../shared/result";
import type { IFlashcardSetRepository } from "../../../Domain/repositories/flashcard/IFlashcardSetRepository";
import type { CreateFlashcardSetDto, FlashcardSetDto, UpdateFlashcardSetDto } from "../../../Domain/dto/flashcard/FlashcardDto";

const cardCountSql = sql<number>`(
  SELECT COUNT(*)::int FROM flashcards fc WHERE fc.set_id = "flashcard_sets"."id"
)`;

export class FlashcardSetRepository implements IFlashcardSetRepository {
  constructor(private readonly db: Db) {}

  private map(row: typeof flashcardSets.$inferSelect, subjectName: string, subjectAcademicYear: string, cardCount: number): FlashcardSetDto {
    return {
      id: row.id,
      name: row.name,
      subjectId: row.subject_id,
      subjectName,
      subjectAcademicYear,
      studentId: row.student_id,
      cardCount,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async listByStudent(studentId: number): Promise<Result<FlashcardSetDto[]>> {
    try {
      const rows = await this.db
        .select({ set: flashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(flashcardSets)
        .innerJoin(subjects, eq(flashcardSets.subject_id, subjects.id))
        .where(eq(flashcardSets.student_id, studentId))
        .orderBy(asc(flashcardSets.name));
      return Ok(rows.map((r) => this.map(r.set, r.subjectName, r.subjectAcademicYear, r.cardCount)));
    } catch {
      return Err("Greška pri učitavanju setova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<FlashcardSetDto | null>> {
    try {
      const [row] = await this.db
        .select({ set: flashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(flashcardSets)
        .innerJoin(subjects, eq(flashcardSets.subject_id, subjects.id))
        .where(eq(flashcardSets.id, id));
      return Ok(row ? this.map(row.set, row.subjectName, row.subjectAcademicYear, row.cardCount) : null);
    } catch {
      return Err("Greška pri učitavanju seta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async isOwner(setId: number, studentId: number): Promise<Result<boolean>> {
    try {
      const [row] = await this.db
        .select({ studentId: flashcardSets.student_id })
        .from(flashcardSets)
        .where(eq(flashcardSets.id, setId));
      return Ok(!!row && row.studentId === studentId);
    } catch {
      return Err("Greška pri proveri vlasništva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(studentId: number, dto: CreateFlashcardSetDto): Promise<Result<FlashcardSetDto>> {
    try {
      const [row] = await this.db.insert(flashcardSets)
        .values({ name: dto.name, subject_id: dto.subjectId, student_id: studentId })
        .returning();
      const found = await this.findById(row.id);
      if (!found.ok) return found;
      return Ok(found.value!);
    } catch {
      return Err("Greška pri kreiranju seta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(setId: number, dto: UpdateFlashcardSetDto): Promise<Result<FlashcardSetDto>> {
    try {
      const updates: Partial<typeof flashcardSets.$inferInsert> = { updatedAt: new Date() };
      if (dto.name !== undefined) updates.name = dto.name;
      const [row] = await this.db.update(flashcardSets)
        .set(updates)
        .where(eq(flashcardSets.id, setId))
        .returning();
      if (!row) return ErrCode(MessageCode.FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
      const found = await this.findById(row.id);
      if (!found.ok) return found;
      return Ok(found.value!);
    } catch {
      return Err("Greška pri izmeni seta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(setId: number): Promise<Result<void>> {
    try {
      await this.db.delete(flashcardSets).where(eq(flashcardSets.id, setId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju seta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
