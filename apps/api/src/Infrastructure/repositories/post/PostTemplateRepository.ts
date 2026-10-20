import { eq, and, asc } from "drizzle-orm";
import type { Db } from "../../db/index";
import { postTemplates } from "../../db/schema";
import { PostTemplate } from "../../../Domain/models/PostTemplate";
import type { IPostTemplateRepository } from "../../../Domain/repositories/post/IPostTemplateRepository";
import type { CreatePostTemplateDto, UpdatePostTemplateDto } from "../../../Domain/dto/posts/PostTemplateDto";
import { type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

export class PostTemplateRepository implements IPostTemplateRepository {
  constructor(private readonly db: Db) {}

  private map(row: typeof postTemplates.$inferSelect): PostTemplate {
    return Object.assign(new PostTemplate(), {
      id: row.id,
      assistant_id: row.assistant_id,
      subjectId: row.subject_id,
      name: row.name,
      title: row.title,
      content: row.content,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  listByAssistant(assistantId: number): Promise<Result<PostTemplate[]>> {
    return repoTry("PostTemplateRepository.listByAssistant", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(postTemplates)
        .where(eq(postTemplates.assistant_id, assistantId))
        .orderBy(asc(postTemplates.name));
      return rows.map((r) => this.map(r));
    });
  }

  create(assistantId: number, dto: CreatePostTemplateDto): Promise<Result<PostTemplate>> {
    return repoTry("PostTemplateRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, postTemplates, {
          assistant_id: assistantId,
          name: dto.name,
          title: dto.title ?? "",
          content: dto.content,
          subject_id: dto.subjectId ?? null,
        });
      return this.map(row);
    });
  }

  update(id: number, assistantId: number, dto: UpdatePostTemplateDto): Promise<Result<PostTemplate>> {
    return repoTry("PostTemplateRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof postTemplates.$inferInsert> = { updatedAt: new Date() };
      if (dto.name    !== undefined) updates.name    = dto.name;
      if (dto.title   !== undefined) updates.title   = dto.title;
      if (dto.content !== undefined) updates.content = dto.content;

      // The assistant_id predicate is the ownership check — a template belonging to someone else
      // simply doesn't match, so it reads as "not found" rather than leaking its existence.
      const [row] = await updateAndReturn(this.db, postTemplates, updates, and(eq(postTemplates.id, id), eq(postTemplates.assistant_id, assistantId))!);
      if (!row) return ErrCode(MessageCode.POST_TEMPLATE_NOT_FOUND);
      return this.map(row);
    });
  }

  delete(id: number, assistantId: number): Promise<Result<boolean>> {
    return repoTry("PostTemplateRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.delete(postTemplates)
        .where(and(eq(postTemplates.id, id), eq(postTemplates.assistant_id, assistantId)));
      return ((result[0] as { affectedRows?: number }).affectedRows ?? 0) > 0;
    });
  }
}
