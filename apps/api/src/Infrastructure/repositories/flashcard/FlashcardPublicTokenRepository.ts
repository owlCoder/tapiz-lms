import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { flashcardSetPublicTokens } from "../../db/schema";
import { Result, Ok, Err } from "../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import type { IFlashcardPublicTokenRepository } from "../../../Domain/repositories/flashcard/IFlashcardPublicTokenRepository";
import { FlashcardSetPublicToken } from "../../../Domain/models/FlashcardSetPublicToken";

export class FlashcardPublicTokenRepository implements IFlashcardPublicTokenRepository {
  constructor(private readonly db: Db) {}

  private toModel(row: typeof flashcardSetPublicTokens.$inferSelect): FlashcardSetPublicToken {
    const m = new FlashcardSetPublicToken();
    m.id = row.id;
    m.token = row.token;
    m.setId = row.set_id;
    m.expiresAt = row.expires_at ?? null;
    m.createdAt = row.created_at;
    return m;
  }

  async upsert(setId: number, expiresAt: Date | null): Promise<Result<FlashcardSetPublicToken>> {
    try {
      await this.db.delete(flashcardSetPublicTokens).where(eq(flashcardSetPublicTokens.set_id, setId));
      const [row] = await this.db.insert(flashcardSetPublicTokens)
        .values({ set_id: setId, expires_at: expiresAt })
        .returning();
      return Ok(this.toModel(row));
    } catch {
      return Err("Greška pri kreiranju tokena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySetId(setId: number): Promise<Result<FlashcardSetPublicToken | null>> {
    try {
      const rows = await this.db.select().from(flashcardSetPublicTokens)
        .where(eq(flashcardSetPublicTokens.set_id, setId)).limit(1);
      return Ok(rows[0] ? this.toModel(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju tokena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByToken(token: string): Promise<Result<FlashcardSetPublicToken | null>> {
    try {
      const rows = await this.db.select().from(flashcardSetPublicTokens)
        .where(eq(flashcardSetPublicTokens.token, token)).limit(1);
      return Ok(rows[0] ? this.toModel(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju tokena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteBySetId(setId: number): Promise<Result<void>> {
    try {
      await this.db.delete(flashcardSetPublicTokens).where(eq(flashcardSetPublicTokens.set_id, setId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju tokena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
