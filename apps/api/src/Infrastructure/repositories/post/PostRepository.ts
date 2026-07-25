import { eq, and, desc, sql, count, isNull, lte, or } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import type { Db } from "../../db/index";
import { posts, postAttachments, pollOptions, pollVotes } from "../../db/schema";
import { Post } from "../../../Domain/models/Post";
import type { IPostRepository, PostPage } from "../../../Domain/repositories/post/IPostRepository";
import type { PostDetailDto } from "../../../Domain/dto/posts/PostDetailDto";
import type { PostAttachmentDto } from "../../../Domain/dto/posts/PostAttachmentDto";
import type { PollDto } from "../../../Domain/dto/posts/PollOptionDto";
import type { CreatePostDto } from "../../../Domain/dto/posts/CreatePostDto";
import type { UpdatePostDto } from "../../../Domain/dto/posts/UpdatePostDto";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";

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

/** Loads poll options + the requester's own vote (if any) for a set of posts in two queries total, regardless of how many posts are in the batch. */
async function loadPolls(
  db: Db,
  postIds: number[],
  requesterStudentId: number | null,
): Promise<Map<number, PollDto>> {
  if (postIds.length === 0) return new Map();

  const optionRows = await db
    .select({ id: pollOptions.id, post_id: pollOptions.post_id, label: pollOptions.label, position: pollOptions.position, voteCount: pollOptions.voteCount })
    .from(pollOptions)
    .where(inArrayInt(pollOptions.post_id, postIds))
    .orderBy(pollOptions.position);

  if (optionRows.length === 0) return new Map();

  const myVotes = requesterStudentId != null
    ? await db
        .select({ post_id: pollVotes.post_id, option_id: pollVotes.option_id })
        .from(pollVotes)
        .where(and(inArrayInt(pollVotes.post_id, postIds), eq(pollVotes.student_id, requesterStudentId)))
    : [];
  const myVoteByPost = new Map(myVotes.map(v => [v.post_id, v.option_id]));

  const optionsByPost = new Map<number, typeof optionRows>();
  for (const o of optionRows) {
    const list = optionsByPost.get(o.post_id) ?? [];
    list.push(o);
    optionsByPost.set(o.post_id, list);
  }

  const pollByPost = new Map<number, PollDto>();
  for (const [postId, options] of optionsByPost) {
    pollByPost.set(postId, {
      closesAt: null, // filled in by the caller from the post row (poll_closes_at lives on `posts`, not per-option)
      options: options.map(o => ({ id: o.id, label: o.label, position: o.position, voteCount: o.voteCount })),
      myVote: myVoteByPost.get(postId) ?? null,
    });
  }
  return pollByPost;
}

function inArrayInt(column: PgColumn, ids: number[]) {
  return sql`${column} = ANY(ARRAY[${sql.join(ids.map(id => sql`${id}`), sql`, `)}]::int[])`;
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

  async findBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number, requesterStudentId: number | null): Promise<Result<PostPage>> {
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
            pollClosesAt:       posts.pollClosesAt,
            pinnedAt:           posts.pinnedAt,
            createdAt:          posts.createdAt,
            updatedAt:          posts.updatedAt,
          })
          .from(posts)
          .where(condition)
          // Pinned first (most recently pinned wins), then newest. NULLS LAST is required —
          // Postgres sorts NULLs first under DESC by default, which would float unpinned posts
          // to the top. Backed by idx_posts_subject_pinned.
          .orderBy(sql`${posts.pinnedAt} DESC NULLS LAST`, desc(posts.createdAt))
          .limit(limit)
          .offset((page - 1) * limit),
      ]);

      const postIds = rows.map(r => r.id);
      const [allAttachments, pollByPost] = await Promise.all([
        postIds.length > 0
          ? this.db
              .select()
              .from(postAttachments)
              .where(sql`${postAttachments.post_id} = ANY(ARRAY[${sql.join(postIds.map(id => sql`${id}`), sql`, `)}]::int[])`)
          : Promise.resolve([]),
        loadPolls(this.db, postIds, requesterStudentId),
      ]);

      const attachmentsByPost = new Map<number, typeof allAttachments>();
      for (const a of allAttachments) {
        const list = attachmentsByPost.get(a.post_id) ?? [];
        list.push(a);
        attachmentsByPost.set(a.post_id, list);
      }

      const data = rows.map(({ content, pollClosesAt, ...r }) => {
        const poll = pollByPost.get(r.id);
        return {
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
          poll: poll ? { ...poll, closesAt: pollClosesAt } : null,
        };
      });

      return Ok({ data, total, totalPages: Math.ceil(total / limit), page });
    } catch {
      return Err("Greška pri učitavanju objava", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number, requesterStudentId: number | null): Promise<Result<PostDetailDto | null>> {
    try {
      const [postRows, attachmentRows, pollByPost] = await Promise.all([
        this.db.select().from(posts).where(eq(posts.id, id)).limit(1),
        this.db.select().from(postAttachments).where(eq(postAttachments.post_id, id)),
        loadPolls(this.db, [id], requesterStudentId),
      ]);

      if (!postRows[0]) return Ok(null);
      const post = postRows[0];
      const poll = pollByPost.get(id);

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
        pinnedAt:           post.pinnedAt           ?? null,
        poll:               poll ? { ...poll, closesAt: post.pollClosesAt ?? null } : null,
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
          pollClosesAt:       dto.pollClosesAt ?? null,
        })
        .returning();

      if (dto.pollOptions && dto.pollOptions.length > 0) {
        await this.db.insert(pollOptions).values(
          dto.pollOptions.map((opt, i) => ({ post_id: row.id, label: opt.label, position: i })),
        );
      }

      return Ok(rowToPost(row));
    } catch {
      return Err("Greška pri čuvanju objave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async votePoll(postId: number, studentId: number, optionId: number): Promise<Result<void>> {
    try {
      const [postRow] = await this.db.select({ pollClosesAt: posts.pollClosesAt }).from(posts).where(eq(posts.id, postId)).limit(1);
      if (!postRow) return ErrCode(MessageCode.POST_NOT_FOUND);
      if (postRow.pollClosesAt && postRow.pollClosesAt <= new Date()) return ErrCode(MessageCode.POLL_CLOSED);

      const [option] = await this.db.select({ id: pollOptions.id }).from(pollOptions)
        .where(and(eq(pollOptions.id, optionId), eq(pollOptions.post_id, postId))).limit(1);
      if (!option) return ErrCode(MessageCode.POLL_OPTION_INVALID);

      await this.db.transaction(async (tx) => {
        const [existing] = await tx.select({ option_id: pollVotes.option_id }).from(pollVotes)
          .where(and(eq(pollVotes.post_id, postId), eq(pollVotes.student_id, studentId))).limit(1);

        if (existing) {
          if (existing.option_id === optionId) return; // no-op, same option re-submitted
          await tx.update(pollOptions).set({ voteCount: sql`${pollOptions.voteCount} - 1` }).where(eq(pollOptions.id, existing.option_id));
          await tx.update(pollVotes).set({ option_id: optionId, votedAt: new Date() })
            .where(and(eq(pollVotes.post_id, postId), eq(pollVotes.student_id, studentId)));
        } else {
          await tx.insert(pollVotes).values({ post_id: postId, student_id: studentId, option_id: optionId });
        }
        await tx.update(pollOptions).set({ voteCount: sql`${pollOptions.voteCount} + 1` }).where(eq(pollOptions.id, optionId));
      });

      return Ok(undefined);
    } catch {
      return Err("Greška pri glasanju", StatusByCode[ErrorCode.INTERNAL]);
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
      // `pinned: true` stamps now; `false` clears. Re-pinning an already-pinned post refreshes
      // the stamp, which is what moves it to the top of the pinned group.
      if (dto.pinned             !== undefined) values.pinnedAt           = dto.pinned ? new Date() : null;

      const [row] = await this.db
        .update(posts)
        .set(values)
        .where(and(eq(posts.id, id), eq(posts.assistant_id, assistantId)))
        .returning();

      if (!row) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);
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
      return ErrCode(MessageCode.ACCESS_CHECK_FAILED);
    }
  }

  async schedule(id: number, assistantId: number, publishAt: Date | null, notifyOnPublish: boolean, publishToAllGroups: boolean): Promise<Result<Post>> {
    try {
      const [row] = await this.db
        .update(posts)
        .set({ publishAt, notifyOnPublish, publishToAllGroups, updatedAt: new Date() })
        .where(and(eq(posts.id, id), eq(posts.assistant_id, assistantId)))
        .returning();
      if (!row) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);
      return Ok(rowToPost(row));
    } catch {
      return Err("Greška pri zakazivanju objave", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
