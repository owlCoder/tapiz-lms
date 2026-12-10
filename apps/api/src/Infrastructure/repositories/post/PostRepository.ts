import { eq, and, desc, sql, count, isNull, lte, or } from "drizzle-orm";
import type { Db } from "../../db/index";
import { posts, postAttachments, pollOptions, pollVotes } from "../../db/schema";
import { Post } from "../../../Domain/models/Post";
import type { IPostRepository, PostPage } from "../../../Domain/repositories/post/IPostRepository";
import type { PostDetailDto } from "../../../Domain/dto/posts/PostDetailDto";
import type { PostAttachmentDto } from "../../../Domain/dto/posts/PostAttachmentDto";
import type { PollDto } from "../../../Domain/dto/posts/PollOptionDto";
import type { CreatePostDto } from "../../../Domain/dto/posts/CreatePostDto";
import type { UpdatePostDto } from "../../../Domain/dto/posts/UpdatePostDto";
import { MessageCode } from "../../../shared/errorCode";
import { Result, ErrCode } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { updateAndReturn } from "../shared/mysqlWrites";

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

function inArrayInt(column: any, ids: number[]) {
  return sql`${column} IN (${sql.join(ids.map(id => sql`${id}`), sql`, `)})`;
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

  findBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number, requesterStudentId: number | null): Promise<Result<PostPage>> {
    return repoTry("PostRepository.findBySubject", MessageCode.INTERNAL_ERROR, async () => {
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
            attachmentCount:    sql<number>`(SELECT COUNT(*) FROM post_attachments WHERE post_id = ${posts.id})`,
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
          // Pinned first (most recently pinned wins), then newest. The boolean sort key puts
          // non-NULL timestamps first, then newest posts. Backed by idx_posts_subject_pinned.
          .orderBy(sql`(${posts.pinnedAt} IS NULL) ASC`, desc(posts.pinnedAt), desc(posts.createdAt), desc(posts.id))
          .limit(limit)
          .offset((page - 1) * limit),
      ]);

      const postIds = rows.map(r => r.id);
      const [allAttachments, pollByPost] = await Promise.all([
        postIds.length > 0
          ? this.db
              .select()
              .from(postAttachments)
              .where(inArrayInt(postAttachments.post_id, postIds))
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

      return { data, total, totalPages: Math.ceil(total / limit), page };
    });
  }

  findById(id: number, requesterStudentId: number | null): Promise<Result<PostDetailDto | null>> {
    return repoTry("PostRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const [postRows, attachmentRows, pollByPost] = await Promise.all([
        this.db.select().from(posts).where(eq(posts.id, id)).limit(1),
        this.db.select().from(postAttachments).where(eq(postAttachments.post_id, id)),
        loadPolls(this.db, [id], requesterStudentId),
      ]);

      if (!postRows[0]) return null;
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

      return {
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
      };
    });
  }

  create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>> {
    return repoTry("PostRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await this.db.transaction(async (tx) => {
        const inserted = await tx.insert(posts).values({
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
        }).$returningId();
        const postId = inserted[0]!.id;

      if (dto.pollOptions && dto.pollOptions.length > 0) {
        await tx.insert(pollOptions).values(
          dto.pollOptions.map((opt, i) => ({ post_id: postId, label: opt.label, position: i })),
        );
      }
        const [created] = await tx.select().from(posts).where(eq(posts.id, postId)).limit(1);
        if (!created) throw new Error("Inserted post could not be read back");
        return created;
      });

      return rowToPost(row);
    });
  }

  votePoll(postId: number, studentId: number, optionId: number): Promise<Result<void>> {
    return repoTry("PostRepository.votePoll", MessageCode.INTERNAL_ERROR, async () => {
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

      return;
    });
  }

  update(id: number, assistantId: number, dto: UpdatePostDto): Promise<Result<Post>> {
    return repoTry("PostRepository.update", MessageCode.INTERNAL_ERROR, async () => {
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

      const [row] = await updateAndReturn(this.db, posts, values, and(eq(posts.id, id), eq(posts.assistant_id, assistantId))!);

      if (!row) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);
      return rowToPost(row);
    });
  }

  delete(id: number, assistantId: number): Promise<Result<boolean>> {
    return repoTry("PostRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db
        .delete(posts)
        .where(and(eq(posts.id, id), eq(posts.assistant_id, assistantId)));
      return ((result[0] as { affectedRows?: number }).affectedRows ?? 0) > 0;
    });
  }

  // Access = the assistant is assigned to the post's subject (owner or co-assistant), so
  // co-assistants can edit/delete shared posts just like the subject owner.
  isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    return repoTry("PostRepository.isOwner", MessageCode.ACCESS_CHECK_FAILED, async () => {
      const [rows] = await this.db.execute(sql`
        SELECT 1 FROM posts p
        WHERE p.id = ${id}
          AND (
            EXISTS (SELECT 1 FROM subjects s WHERE s.id = p.subject_id AND s.assistant_id = ${assistantId})
            OR EXISTS (SELECT 1 FROM subject_assistants sa WHERE sa.subject_id = p.subject_id AND sa.assistant_id = ${assistantId})
          )
        LIMIT 1
      `);
      return (rows as unknown as unknown[]).length > 0;
    });
  }

  schedule(id: number, assistantId: number, publishAt: Date | null, notifyOnPublish: boolean, publishToAllGroups: boolean): Promise<Result<Post>> {
    return repoTry("PostRepository.schedule", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, posts, { publishAt, notifyOnPublish, publishToAllGroups, updatedAt: new Date() }, and(eq(posts.id, id), eq(posts.assistant_id, assistantId))!);
      if (!row) return ErrCode(MessageCode.POST_NOT_FOUND_OR_FORBIDDEN);
      return rowToPost(row);
    });
  }
}
