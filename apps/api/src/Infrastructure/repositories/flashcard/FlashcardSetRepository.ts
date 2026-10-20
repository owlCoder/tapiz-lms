import { asc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { flashcardSets, subjects } from "../../db/schema";
import { Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCode } from "../../../shared/result";
import type { IFlashcardSetRepository } from "../../../Domain/repositories/flashcard/IFlashcardSetRepository";
import type { CreateFlashcardSetDto, FlashcardSetDto, UpdateFlashcardSetDto } from "../../../Domain/dto/flashcard/FlashcardDto";
import { repoTry } from "../repoTry";

import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

const cardCountSql = sql<number>`(
  SELECT COUNT(*) FROM flashcards fc WHERE fc.set_id = ${flashcardSets.id}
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

  listByStudent(studentId: number): Promise<Result<FlashcardSetDto[]>> {
    return repoTry("FlashcardSetRepository.listByStudent", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ set: flashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(flashcardSets)
        .innerJoin(subjects, eq(flashcardSets.subject_id, subjects.id))
        .where(eq(flashcardSets.student_id, studentId))
        .orderBy(asc(flashcardSets.name));
      return rows.map((r) => this.map(r.set, r.subjectName, r.subjectAcademicYear, r.cardCount));
    });
  }

  findById(id: number): Promise<Result<FlashcardSetDto | null>> {
    return repoTry("FlashcardSetRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .select({ set: flashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(flashcardSets)
        .innerJoin(subjects, eq(flashcardSets.subject_id, subjects.id))
        .where(eq(flashcardSets.id, id));
      return row ? this.map(row.set, row.subjectName, row.subjectAcademicYear, row.cardCount) : null;
    });
  }

  isOwner(setId: number, studentId: number): Promise<Result<boolean>> {
    return repoTry("FlashcardSetRepository.isOwner", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .select({ studentId: flashcardSets.student_id })
        .from(flashcardSets)
        .where(eq(flashcardSets.id, setId));
      return !!row && row.studentId === studentId;
    });
  }

  create(studentId: number, dto: CreateFlashcardSetDto): Promise<Result<FlashcardSetDto>> {
    return repoTry("FlashcardSetRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, flashcardSets,
        { name: dto.name, subject_id: dto.subjectId, student_id: studentId });
      const found = await this.findById(row.id);
      if (!found.ok) return found;
      return found.value!;
    });
  }

  update(setId: number, dto: UpdateFlashcardSetDto): Promise<Result<FlashcardSetDto>> {
    return repoTry("FlashcardSetRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof flashcardSets.$inferInsert> = { updatedAt: new Date() };
      if (dto.name !== undefined) updates.name = dto.name;
      const [row] = await updateAndReturn(this.db, flashcardSets, updates, eq(flashcardSets.id, setId));
      if (!row) return ErrCode(MessageCode.FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
      const found = await this.findById(row.id);
      if (!found.ok) return found;
      return found.value!;
    });
  }

  delete(setId: number): Promise<Result<void>> {
    return repoTry("FlashcardSetRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(flashcardSets).where(eq(flashcardSets.id, setId));
      return;
    });
  }
}
