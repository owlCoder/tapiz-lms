import { desc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { newsPosts } from "../../db/schema";
import type { INewsRepository } from "../../../Domain/repositories/news/INewsRepository";
import { NewsPost } from "../../../Domain/models/NewsPost";
import type { CreateNewsPostDto } from "../../../Domain/dto/news/CreateNewsPostDto";
import type { UpdateNewsPostDto } from "../../../Domain/dto/news/UpdateNewsPostDto";
import type { Result } from "../../../shared/result";
import { ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

function toModel(row: typeof newsPosts.$inferSelect): NewsPost {
  return Object.assign(new NewsPost(), {
    id: row.id,
    title: row.title,
    summary: row.summary,
    contentMarkdown: row.content_markdown,
    type: row.type,
    published: row.is_published,
    authorId: row.author_id,
    authorRole: row.author_role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  });
}

export class NewsRepository implements INewsRepository {
  constructor(private readonly db: Db) {}

  listAll(limit = 200): Promise<Result<NewsPost[]>> {
    return repoTry("NewsRepository.listAll", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(newsPosts).orderBy(desc(newsPosts.created_at)).limit(limit);
      return rows.map(toModel);
    });
  }

  listPublic(limit = 200): Promise<Result<NewsPost[]>> {
    return repoTry("NewsRepository.listPublic", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(newsPosts)
        .where(eq(newsPosts.is_published, true))
        .orderBy(desc(newsPosts.published_at), desc(newsPosts.created_at))
        .limit(limit);
      return rows.map(toModel);
    });
  }

  create(authorId: number, dto: CreateNewsPostDto): Promise<Result<NewsPost>> {
    return repoTry("NewsRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const now = new Date();
      const isPublished = dto.published ?? false;
      const row = await insertAndReturn(this.db, newsPosts, {
          title: dto.title,
          summary: dto.summary,
          content_markdown: dto.contentMarkdown,
          type: dto.type,
          is_published: isPublished,
          author_id: authorId,
          author_role: "super_admin",
          created_at: now,
          updated_at: now,
          published_at: isPublished ? now : null,
        });
      return toModel(row);
    });
  }

  update(id: number, dto: UpdateNewsPostDto): Promise<Result<NewsPost>> {
    return repoTry("NewsRepository.update", MessageCode.INTERNAL_ERROR, async () => {
      const [existing] = await this.db.select().from(newsPosts).where(eq(newsPosts.id, id)).limit(1);
      if (!existing) return ErrCode(MessageCode.NEWS_NOT_FOUND);

      const nextPublished = dto.published ?? existing.is_published;
      const publishTransition = !existing.is_published && nextPublished;

      const [row] = await updateAndReturn(this.db, newsPosts, {
          title: dto.title ?? existing.title,
          summary: dto.summary ?? existing.summary,
          content_markdown: dto.contentMarkdown ?? existing.content_markdown,
          type: dto.type ?? existing.type,
          is_published: nextPublished,
          published_at: dto.published === undefined
            ? existing.published_at
            : (nextPublished ? (publishTransition ? new Date() : existing.published_at ?? new Date()) : null),
          updated_at: new Date(),
        }, eq(newsPosts.id, id));

      return toModel(row);
    });
  }

  delete(id: number): Promise<Result<boolean>> {
    return repoTry("NewsRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.delete(newsPosts).where(eq(newsPosts.id, id));
      return ((result[0] as { affectedRows?: number }).affectedRows ?? 0) > 0;
    });
  }
}

