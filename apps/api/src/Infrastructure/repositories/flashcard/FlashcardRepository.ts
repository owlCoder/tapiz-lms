import { asc, eq, and, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { flashcards } from "../../db/schema";
import { Result, Ok, Err } from "../../../shared/result";
import { StatusByCode, ErrorCode, MessageCode } from "../../../shared/errorCode";
import { ErrCode } from "../../../shared/result";
import type { IFlashcardRepository } from "../../../Domain/repositories/flashcard/IFlashcardRepository";
import type { CreateFlashcardDto, FlashcardDto, UpdateFlashcardDto } from "../../../Domain/dto/flashcard/FlashcardDto";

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

  async listBySet(setId: number): Promise<Result<FlashcardDto[]>> {
    try {
      const rows = await this.db.select().from(flashcards)
        .where(eq(flashcards.set_id, setId))
        .orderBy(asc(flashcards.position), asc(flashcards.id));
      return Ok(rows.map(toDto));
    } catch {
      return Err("Greška pri učitavanju kartica", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async add(setId: number, dto: CreateFlashcardDto): Promise<Result<FlashcardDto>> {
    try {
      const [{ next }] = await this.db
        .select({ next: sql<number>`COALESCE(MAX(${flashcards.position}), -1) + 1` })
        .from(flashcards)
        .where(eq(flashcards.set_id, setId));
      const [row] = await this.db.insert(flashcards)
        .values({ set_id: setId, question: dto.question, answer: dto.answer, position: next })
        .returning();
      return Ok(toDto(row));
    } catch {
      return Err("Greška pri dodavanju kartice", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(cardId: number, setId: number, dto: UpdateFlashcardDto): Promise<Result<FlashcardDto>> {
    try {
      const updates: Partial<typeof flashcards.$inferInsert> = {};
      if (dto.question !== undefined) updates.question = dto.question;
      if (dto.answer !== undefined) updates.answer = dto.answer;
      const [row] = await this.db.update(flashcards)
        .set(updates)
        .where(and(eq(flashcards.id, cardId), eq(flashcards.set_id, setId)))
        .returning();
      if (!row) return ErrCode(MessageCode.FLASHCARD_NOT_FOUND);
      return Ok(toDto(row));
    } catch {
      return Err("Greška pri izmeni kartice", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(cardId: number, setId: number): Promise<Result<boolean>> {
    try {
      const deleted = await this.db.delete(flashcards)
        .where(and(eq(flashcards.id, cardId), eq(flashcards.set_id, setId)))
        .returning({ id: flashcards.id });
      return Ok(deleted.length > 0);
    } catch {
      return Err("Greška pri brisanju kartice", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
