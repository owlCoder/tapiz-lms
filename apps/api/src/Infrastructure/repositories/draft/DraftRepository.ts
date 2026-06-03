import { eq, and, isNull } from "drizzle-orm";
import type { Db } from "../../db/index";
import { contentDrafts } from "../../db/schema";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

export type DraftContent = Record<string, unknown>;

export interface DraftDto {
  id: number;
  entityType: string;
  entityId: number | null;
  assistantId: number;
  subjectId: number | null;
  content: DraftContent;
  updatedAt: Date;
  expiresAt: Date;
}

export class DraftRepository {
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

      const existing = await this.db
        .select()
        .from(contentDrafts)
        .where(existingCondition)
        .limit(1);

      if (existing[0]) {
        const [row] = await this.db
          .update(contentDrafts)
          .set({ content, updatedAt: now, expiresAt })
          .where(eq(contentDrafts.id, existing[0].id))
          .returning();
        return Ok(rowToDto(row));
      } else {
        const [row] = await this.db
          .insert(contentDrafts)
          .values({ entityType, entityId, assistantId, subjectId, content, expiresAt, updatedAt: now })
          .returning();
        return Ok(rowToDto(row));
      }
    } catch {
      return Err("Greška pri čuvanju nacrta", StatusByCode[ErrorCode.INTERNAL]);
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
    } catch {
      return Err("Greška pri učitavanju nacrta", StatusByCode[ErrorCode.INTERNAL]);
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
    } catch {
      return Err("Greška pri brisanju nacrta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listForAssistant(assistantId: number): Promise<Result<DraftDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(contentDrafts)
        .where(eq(contentDrafts.assistantId, assistantId));
      return Ok(rows.map(rowToDto));
    } catch {
      return Err("Greška pri učitavanju nacrta", StatusByCode[ErrorCode.INTERNAL]);
    }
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
