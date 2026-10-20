import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { postAttachments } from "../../db/schema";
import { PostAttachment } from "../../../Domain/models/PostAttachment";
import type { IPostAttachmentRepository } from "../../../Domain/repositories/post/IPostAttachmentRepository";
import type { PostAttachmentDto } from "../../../Domain/dto/posts/PostAttachmentDto";
import { MessageCode } from "../../../shared/errorCode";
import { Result } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { insertAndReturn } from "../shared/mysqlWrites";

function rowToModel(row: typeof postAttachments.$inferSelect): PostAttachment {
  return Object.assign(new PostAttachment(), row);
}

export class PostAttachmentRepository implements IPostAttachmentRepository {
  constructor(private readonly db: Db) {}

  findByPost(postId: number): Promise<Result<PostAttachmentDto[]>> {
    return repoTry("PostAttachmentRepository.findByPost", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(postAttachments)
        .where(eq(postAttachments.post_id, postId));

      return rows.map((r) => ({
        id:         r.id,
        post_id:    r.post_id,
        fileId:     r.fileId,
        fileName:   r.fileName,
        mimeType:   r.mimeType,
        size:       r.size,
        uploadedAt: r.uploadedAt,
      }));
    });
  }

  findById(id: number): Promise<Result<PostAttachmentDto | null>> {
    return repoTry("PostAttachmentRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(postAttachments)
        .where(eq(postAttachments.id, id))
        .limit(1);

      if (!rows[0]) return null;
      const r = rows[0];
      return { id: r.id, post_id: r.post_id, fileId: r.fileId, fileName: r.fileName, mimeType: r.mimeType, size: r.size, uploadedAt: r.uploadedAt };
    });
  }

  create(postId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<PostAttachment>> {
    return repoTry("PostAttachmentRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, postAttachments, { post_id: postId, fileId, fileName, mimeType, size });
      return rowToModel(row);
    });
  }

  delete(id: number, postId: number): Promise<Result<boolean>> {
    return repoTry("PostAttachmentRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db
        .delete(postAttachments)
        .where(and(eq(postAttachments.id, id), eq(postAttachments.post_id, postId)));
      return ((result[0] as { affectedRows?: number }).affectedRows ?? 0) > 0;
    });
  }
}
