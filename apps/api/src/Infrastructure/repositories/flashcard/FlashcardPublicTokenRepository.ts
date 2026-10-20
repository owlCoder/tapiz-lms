import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { flashcardSetPublicTokens, flashcardSets } from "../../db/schema";
import { Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IFlashcardPublicTokenRepository } from "../../../Domain/repositories/flashcard/IFlashcardPublicTokenRepository";
import { FlashcardSetPublicToken } from "../../../Domain/models/FlashcardSetPublicToken";
import { repoTry } from "../repoTry";
import { insertAndReturn } from "../shared/mysqlWrites";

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

  upsert(setId: number, expiresAt: Date | null): Promise<Result<FlashcardSetPublicToken>> {
    return repoTry("FlashcardPublicTokenRepository.upsert", MessageCode.INTERNAL_ERROR, async () => {
      const row = await this.db.transaction(async (tx) => {
        await tx.select({ id: flashcardSets.id }).from(flashcardSets)
          .where(eq(flashcardSets.id, setId)).for("update");
        await tx.delete(flashcardSetPublicTokens).where(eq(flashcardSetPublicTokens.set_id, setId));
        return insertAndReturn(tx, flashcardSetPublicTokens, { set_id: setId, expires_at: expiresAt });
      });
      return this.toModel(row);
    });
  }

  findBySetId(setId: number): Promise<Result<FlashcardSetPublicToken | null>> {
    return repoTry("FlashcardPublicTokenRepository.findBySetId", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(flashcardSetPublicTokens)
        .where(eq(flashcardSetPublicTokens.set_id, setId)).limit(1);
      return rows[0] ? this.toModel(rows[0]) : null;
    });
  }

  findByToken(token: string): Promise<Result<FlashcardSetPublicToken | null>> {
    return repoTry("FlashcardPublicTokenRepository.findByToken", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(flashcardSetPublicTokens)
        .where(eq(flashcardSetPublicTokens.token, token)).limit(1);
      return rows[0] ? this.toModel(rows[0]) : null;
    });
  }

  deleteBySetId(setId: number): Promise<Result<void>> {
    return repoTry("FlashcardPublicTokenRepository.deleteBySetId", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(flashcardSetPublicTokens).where(eq(flashcardSetPublicTokens.set_id, setId));
      return;
    });
  }
}
