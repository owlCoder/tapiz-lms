import { asc, eq, and, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { flashcards } from "../../db/schema";
import { Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCode } from "../../../shared/result";
import type { IFlashcardRepository } from "../../../Domain/repositories/flashcard/IFlashcardRepository";
import type { CreateFlashcardDto, FlashcardDto, UpdateFlashcardDto } from "../../../Domain/dto/flashcard/FlashcardDto";
import { repoTry } from "../repoTry";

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
      const [row] = await this.db.insert(flashcards)
        .values({ set_id: setId, question: dto.question, answer: dto.answer, position: next })
        .returning();
      return toDto(row);
    });
  }

  update(cardId: number, setId: number, dto: UpdateFlashcardDto): Promise<Result<FlashcardDto>> {
    return repoTry("FlashcardRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof flashcards.$inferInsert> = {};
      if (dto.question !== undefined) updates.question = dto.question;
      if (dto.answer !== undefined) updates.answer = dto.answer;
      const [row] = await this.db.update(flashcards)
        .set(updates)
        .where(and(eq(flashcards.id, cardId), eq(flashcards.set_id, setId)))
        .returning();
      if (!row) return ErrCode(MessageCode.FLASHCARD_NOT_FOUND);
      return toDto(row);
    });
  }

  delete(cardId: number, setId: number): Promise<Result<boolean>> {
    return repoTry("FlashcardRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      const deleted = await this.db.delete(flashcards)
        .where(and(eq(flashcards.id, cardId), eq(flashcards.set_id, setId)))
        .returning({ id: flashcards.id });
      return deleted.length > 0;
    });
  }
}
