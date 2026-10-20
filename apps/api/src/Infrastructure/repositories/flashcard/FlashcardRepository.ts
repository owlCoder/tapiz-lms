import { asc, eq, and, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { flashcards } from "../../db/schema";
import { Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCode } from "../../../shared/result";
import type { IFlashcardRepository } from "../../../Domain/repositories/flashcard/IFlashcardRepository";
import type { CreateFlashcardDto, FlashcardDto, UpdateFlashcardDto } from "../../../Domain/dto/flashcard/FlashcardDto";
import { repoTry } from "../repoTry";
import { deleteAndReturn, insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

function toDto(row: typeof flashcards.$inferSelect): FlashcardDto {
  return {
    id: row.id,
    setId: row.set_id,
    question: row.question,
    answer: row.answer,
    position: row.position,
    createdAt: row.createdAt,
  };
}

export class FlashcardRepository implements IFlashcardRepository {
  constructor(private readonly db: Db) {}

  listBySet(setId: number): Promise<Result<FlashcardDto[]>> {
    return repoTry("FlashcardRepository.listBySet", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(flashcards)
        .where(eq(flashcards.set_id, setId))
        .orderBy(asc(flashcards.position), asc(flashcards.id));
      return rows.map(toDto);
    });
  }

  add(setId: number, dto: CreateFlashcardDto): Promise<Result<FlashcardDto>> {
    return repoTry("FlashcardRepository.add", MessageCode.INTERNAL_ERROR, async () => {
      const [{ next }] = await this.db
        .select({ next: sql<number>`COALESCE(MAX(${flashcards.position}), -1) + 1` })
        .from(flashcards)
        .where(eq(flashcards.set_id, setId));
      const row = await insertAndReturn(this.db, flashcards, { set_id: setId, question: dto.question, answer: dto.answer, position: next });
      return toDto(row);
    });
  }

  update(cardId: number, setId: number, dto: UpdateFlashcardDto): Promise<Result<FlashcardDto>> {
    return repoTry("FlashcardRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof flashcards.$inferInsert> = {};
      if (dto.question !== undefined) updates.question = dto.question;
      if (dto.answer !== undefined) updates.answer = dto.answer;
      const [row] = await updateAndReturn(this.db, flashcards, updates, and(eq(flashcards.id, cardId), eq(flashcards.set_id, setId))!);
      if (!row) return ErrCode(MessageCode.FLASHCARD_NOT_FOUND);
      return toDto(row);
    });
  }

  delete(cardId: number, setId: number): Promise<Result<boolean>> {
    return repoTry("FlashcardRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      const deleted = await deleteAndReturn(this.db, flashcards, and(eq(flashcards.id, cardId), eq(flashcards.set_id, setId))!);
      return deleted.length > 0;
    });
  }
}
