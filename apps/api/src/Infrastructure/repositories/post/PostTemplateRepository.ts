import { eq, and, asc } from "drizzle-orm";
import type { Db } from "../../db/index";
import { postTemplates } from "../../db/schema";
import { PostTemplate } from "../../../Domain/models/PostTemplate";
import type { IPostTemplateRepository } from "../../../Domain/repositories/post/IPostTemplateRepository";
import type { CreatePostTemplateDto, UpdatePostTemplateDto } from "../../../Domain/dto/posts/PostTemplateDto";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";

export class PostTemplateRepository implements IPostTemplateRepository {
  constructor(private readonly db: Db) {}

  private map(row: typeof postTemplates.$inferSelect): PostTemplate {
    return Object.assign(new PostTemplate(), {
      id: row.id,
      assistant_id: row.assistant_id,
      name: row.name,
      title: row.title,
      content: row.content,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async listByAssistant(assistantId: number): Promise<Result<PostTemplate[]>> {
    try {
      const rows = await this.db.select().from(postTemplates)
        .where(eq(postTemplates.assistant_id, assistantId))
        .orderBy(asc(postTemplates.name));
      return Ok(rows.map((r) => this.map(r)));
    } catch {
      return Err("Greška pri učitavanju šablona", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, dto: CreatePostTemplateDto): Promise<Result<PostTemplate>> {
    try {
      const [row] = await this.db.insert(postTemplates)
        .values({
          assistant_id: assistantId,
          name: dto.name,
          title: dto.title ?? "",
          content: dto.content,
        })
        .returning();
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri kreiranju šablona", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, assistantId: number, dto: UpdatePostTemplateDto): Promise<Result<PostTemplate>> {
    try {
      const updates: Partial<typeof postTemplates.$inferInsert> = { updatedAt: new Date() };
      if (dto.name    !== undefined) updates.name    = dto.name;
      if (dto.title   !== undefined) updates.title   = dto.title;
      if (dto.content !== undefined) updates.content = dto.content;

      // The assistant_id predicate is the ownership check — a template belonging to someone else
      // simply doesn't match, so it reads as "not found" rather than leaking its existence.
      const [row] = await this.db.update(postTemplates)
        .set(updates)
        .where(and(eq(postTemplates.id, id), eq(postTemplates.assistant_id, assistantId)))
        .returning();
      if (!row) return ErrCode(MessageCode.POST_TEMPLATE_NOT_FOUND);
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri ažuriranju šablona", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db.delete(postTemplates)
        .where(and(eq(postTemplates.id, id), eq(postTemplates.assistant_id, assistantId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju šablona", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
