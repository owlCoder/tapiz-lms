import { eq, and, isNull } from "drizzle-orm";
import type { Db } from "../../db/index";
import { contentDrafts } from "../../db/schema";
import { Ok, type Result, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import type { DraftContent, DraftDto } from "../../../Domain/dto/draft/DraftDto";
import type { IDraftRepository } from "../../../Domain/repositories/draft/IDraftRepository";
import { repoTry } from "../repoTry";

export class DraftRepository implements IDraftRepository {
  constructor(private readonly db: Db) {}

  async upsert(
    assistantId: number,
    entityType: string,
    entityId: number | null,
    subjectId: number | null,
    content: DraftContent,
  ): Promise<Result<DraftDto>> {
    try {
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const now = new Date();

      const existingCondition = entityId !== null
        ? and(
            eq(contentDrafts.assistantId, assistantId),
            eq(contentDrafts.entityType, entityType),
            eq(contentDrafts.entityId, entityId),
          )
        : and(
            eq(contentDrafts.assistantId, assistantId),
            eq(contentDrafts.entityType, entityType),
            isNull(contentDrafts.entityId),
          );

      // MySQL has no targeted conflict clause. The generated nullable unique guards make this
      // one logical key atomic for both entityId values; omit subjectId on duplicate to preserve
      // the established row's scope.
      await this.db.insert(contentDrafts)
        .values({ entityType, entityId, assistantId, subjectId, content, expiresAt, updatedAt: now })
        .onDuplicateKeyUpdate({ set: { content, updatedAt: now, expiresAt } });
      const [row] = await this.db.select().from(contentDrafts).where(existingCondition).limit(1);
      if (!row) throw new Error("Draft upsert completed without a matching row");
      return Ok(rowToDto(row));
    } catch (e) {
      getAppLogger().error("[DraftRepository.upsert]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async findOne(
    assistantId: number,
    entityType: string,
    entityId: number | null,
  ): Promise<Result<DraftDto | null>> {
    try {
      const condition = entityId !== null
        ? and(
            eq(contentDrafts.assistantId, assistantId),
            eq(contentDrafts.entityType, entityType),
            eq(contentDrafts.entityId, entityId),
          )
        : and(
            eq(contentDrafts.assistantId, assistantId),
            eq(contentDrafts.entityType, entityType),
            isNull(contentDrafts.entityId),
          );
      const rows = await this.db.select().from(contentDrafts).where(condition).limit(1);
      return Ok(rows[0] ? rowToDto(rows[0]) : null);
    } catch (e) {
      getAppLogger().error("[DraftRepository.findOne]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  async delete(
    assistantId: number,
    entityType: string,
    entityId: number | null,
  ): Promise<Result<void>> {
    try {
      const condition = entityId !== null
        ? and(
            eq(contentDrafts.assistantId, assistantId),
            eq(contentDrafts.entityType, entityType),
            eq(contentDrafts.entityId, entityId),
          )
        : and(
            eq(contentDrafts.assistantId, assistantId),
            eq(contentDrafts.entityType, entityType),
            isNull(contentDrafts.entityId),
          );
      await this.db.delete(contentDrafts).where(condition);
      return Ok(undefined);
    } catch (e) {
      getAppLogger().error("[DraftRepository.delete]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  listForAssistant(assistantId: number): Promise<Result<DraftDto[]>> {
    return repoTry("DraftRepository.listForAssistant", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(contentDrafts)
        .where(eq(contentDrafts.assistantId, assistantId));
      return rows.map(rowToDto);
    });
  }
}

function rowToDto(row: typeof contentDrafts.$inferSelect): DraftDto {
  return {
    id: row.id,
    entityType: row.entityType,
    entityId: row.entityId,
    assistantId: row.assistantId,
    subjectId: row.subjectId,
    content: row.content as DraftContent,
    updatedAt: row.updatedAt,
    expiresAt: row.expiresAt,
  };
}
