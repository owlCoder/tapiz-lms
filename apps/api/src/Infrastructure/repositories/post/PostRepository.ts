import { eq, and, desc, sql, count, isNull, lte, or } from "drizzle-orm";
import type { Db } from "../../db/index";
import { posts, postAttachments } from "../../db/schema";
import { Post } from "../../../Domain/models/Post";
import type { IPostRepository, PostPage } from "../../../Domain/repositories/post/IPostRepository";
import type { PostDetailDto } from "../../../Domain/dto/posts/PostDetailDto";
import type { PostAttachmentDto } from "../../../Domain/dto/posts/PostAttachmentDto";
import type { CreatePostDto } from "../../../Domain/dto/posts/CreatePostDto";
import type { UpdatePostDto } from "../../../Domain/dto/posts/UpdatePostDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";

function postVisibleCondition(subjectId: number) {
  return and(
    eq(posts.subject_id, subjectId),
    eq(posts.isPublished, true),
    or(isNull(posts.publishAt), lte(posts.publishAt, sql`NOW()`)),
    sql`(${posts.expiresAt} IS NULL OR ${posts.expiresAt} > NOW())`,
  );
}

function rowToPost(row: typeof posts.$inferSelect): Post {
  return Object.assign(new Post(), row);
}

function extractTextPreview(content: string, maxLen = 150): string {
  try {
    const doc = JSON.parse(content) as { content?: { content?: { text?: string }[] }[] };
    const parts: string[] = [];
    for (const node of doc.content ?? []) {
      for (const child of node.content ?? []) {
        if (child.text) parts.push(child.text);
      }
      if (parts.join(" ").length >= maxLen) break;
    }
    const full = parts.join(" ").trim();
    return full.length > maxLen ? full.slice(0, maxLen).trimEnd() + "…" : full;
  } catch {
    return "";
  }
}

export class PostRepository implements IPostRepository {
  constructor(private readonly db: Db) {}

  async findBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number): Promise<Result<PostPage>> {
    try {
      const condition = publishedOnly
        ? postVisibleCondition(subjectId)
        : eq(posts.subject_id, subjectId);

      const [[{ total }], rows] = await Promise.all([
        this.db.select({ total: count() }).from(posts).where(condition),
        this.db
          .select({
            id:                 posts.id,
            title:              posts.title,
            content:            posts.content,
            isPublished:        posts.isPublished,
            subject_id:         posts.subject_id,
            assistant_id:       posts.assistant_id,
            attachmentCount:    sql<number>`(SELECT COUNT(*) FROM post_attachments WHERE post_id = ${posts.id})::int`,
            publishAt:          posts.publishAt,
            expiresAt:          posts.expiresAt,
            lockAfter:          posts.lockAfter,
            notifyOnPublish:    posts.notifyOnPublish,
            publishToAllGroups: posts.publishToAllGroups,
            createdAt:          posts.createdAt,
            updatedAt:          posts.updatedAt,
          })
          .from(posts)
          .where(condition)
          .orderBy(desc(posts.createdAt))
          .limit(limit)
          .offset((page - 1) * limit),
      ]);

      const postIds = rows.map(r => r.id);
      const allAttachments = postIds.length > 0
        ? await this.db
            .select()
            .from(postAttachments)
            .where(sql`${postAttachments.post_id} = ANY(ARRAY[${sql.join(postIds.map(id => sql`${id}`), sql`, `)}]::int[])`)
        : [];

      const attachmentsByPost = new Map<number, typeof allAttachments>();
      for (const a of allAttachments) {
        const list = attachmentsByPost.get(a.post_id) ?? [];
        list.push(a);
        attachmentsByPost.set(a.post_id, list);
      }

      const data = rows.map(({ content, ...r }) => ({
        ...r,
        contentPreview: extractTextPreview(content),
        attachments: (attachmentsByPost.get(r.id) ?? []).map(a => ({
          id:         a.id,
          post_id:    a.post_id,
          fileId:     a.fileId,
          fileName:   a.fileName,
          mimeType:   a.mimeType,
          size:       a.size,
          uploadedAt: a.uploadedAt,
        })),
      }));

      return Ok({ data, total, totalPages: Math.ceil(total / limit), page });
    } catch {
      return Err("Greška pri učitavanju objava", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<PostDetailDto | null>> {
    try {
      const [postRows, attachmentRows] = await Promise.all([
        this.db.select().from(posts).where(eq(posts.id, id)).limit(1),
        this.db.select().from(postAttachments).where(eq(postAttachments.post_id, id)),
      ]);

      if (!postRows[0]) return Ok(null);
      const post = postRows[0];

      const attachments: PostAttachmentDto[] = attachmentRows.map((a) => ({
        id:         a.id,
        post_id:    a.post_id,
        fileId:     a.fileId,
        fileName:   a.fileName,
        mimeType:   a.mimeType,
        size:       a.size,
        uploadedAt: a.uploadedAt,
      }));

      return Ok({
        id:                 post.id,
        title:              post.title,
        content:            post.content,
        isPublished:        post.isPublished,
        subject_id:         post.subject_id,
        assistant_id:       post.assistant_id,
        attachments,
        publishAt:          post.publishAt          ?? null,
        expiresAt:          post.expiresAt          ?? null,
        lockAfter:          post.lockAfter           ?? null,
        notifyOnPublish:    post.notifyOnPublish    ?? false,
        publishToAllGroups: post.publishToAllGroups ?? false,
        createdAt:          post.createdAt,
        updatedAt:          post.updatedAt,
      });
    } catch {
      return Err("Greška pri učitavanju objave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>> {
    try {
      const [row] = await this.db
        .insert(posts)
        .values({
          title:              dto.title,
          content:            dto.content,
          isPublished:        dto.isPublished ?? false,
          subject_id:         subjectId,
          assistant_id:       assistantId,
          publishAt:          dto.publishAt ?? null,
          expiresAt:          dto.expiresAt ?? null,
          lockAfter:          dto.lockAfter ?? null,
          notifyOnPublish:    dto.notifyOnPublish ?? false,
          publishToAllGroups: dto.publishToAllGroups ?? false,
        })
        .returning();
      return Ok(rowToPost(row));
    } catch {
      return Err("Greška pri čuvanju objave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, assistantId: number, dto: UpdatePostDto): Promise<Result<Post>> {
    try {
      const values: Partial<typeof posts.$inferInsert> = { updatedAt: new Date() };
      if (dto.title              !== undefined) values.title              = dto.title;
      if (dto.content            !== undefined) values.content            = dto.content;
      if (dto.isPublished        !== undefined) values.isPublished        = dto.isPublished;
      if (dto.publishAt          !== undefined) values.publishAt          = dto.publishAt;
      if (dto.expiresAt          !== undefined) values.expiresAt          = dto.expiresAt;
      if (dto.lockAfter          !== undefined) values.lockAfter          = dto.lockAfter;
      if (dto.notifyOnPublish    !== undefined) values.notifyOnPublish    = dto.notifyOnPublish;
      if (dto.publishToAllGroups !== undefined) values.publishToAllGroups = dto.publishToAllGroups;

      const [row] = await this.db
        .update(posts)
        .set(values)
        .where(and(eq(posts.id, id), eq(posts.assistant_id, assistantId)))
        .returning();

      if (!row) return Err("Objava nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
      return Ok(rowToPost(row));
    } catch {
      return Err("Greška pri ažuriranju objave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(posts)
        .where(and(eq(posts.id, id), eq(posts.assistant_id, assistantId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju objave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // Access = the assistant is assigned to the post's subject (owner or co-assistant), so
  // co-assistants can edit/delete shared posts just like the subject owner.
  async isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db.execute(sql`
        SELECT 1 FROM posts p
        WHERE p.id = ${id}
          AND (
            EXISTS (SELECT 1 FROM subjects s WHERE s.id = p.subject_id AND s.assistant_id = ${assistantId})
            OR EXISTS (SELECT 1 FROM subject_assistants sa WHERE sa.subject_id = p.subject_id AND sa.assistant_id = ${assistantId})
          )
        LIMIT 1
      `);
      return Ok(rows.rows.length > 0);
    } catch {
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async schedule(id: number, assistantId: number, publishAt: Date | null, notifyOnPublish: boolean, publishToAllGroups: boolean): Promise<Result<Post>> {
    try {
      const [row] = await this.db
        .update(posts)
        .set({ publishAt, notifyOnPublish, publishToAllGroups, updatedAt: new Date() })
        .where(and(eq(posts.id, id), eq(posts.assistant_id, assistantId)))
        .returning();
      if (!row) return Err("Objava nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
      return Ok(rowToPost(row));
    } catch {
      return Err("Greška pri zakazivanju objave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
