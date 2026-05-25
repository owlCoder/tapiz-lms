import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { postAttachments } from "../../db/schema";
import { PostAttachment } from "../../../Domain/models/PostAttachment";
import type { IPostAttachmentRepository } from "../../../Domain/repositories/post/IPostAttachmentRepository";
import type { PostAttachmentDto } from "../../../Domain/dto/posts/PostAttachmentDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";

function rowToModel(row: typeof postAttachments.$inferSelect): PostAttachment {
  return Object.assign(new PostAttachment(), row);
}

export class PostAttachmentRepository implements IPostAttachmentRepository {
  constructor(private readonly db: Db) {}

  async findByPost(postId: number): Promise<Result<PostAttachmentDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(postAttachments)
        .where(eq(postAttachments.post_id, postId));

      return Ok(rows.map((r) => ({
        id:         r.id,
        post_id:    r.post_id,
        fileId:     r.fileId,
        fileName:   r.fileName,
        mimeType:   r.mimeType,
        size:       r.size,
        uploadedAt: r.uploadedAt,
      })));
    } catch {
      return Err("Greška pri učitavanju priloženih fajlova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<PostAttachmentDto | null>> {
    try {
      const rows = await this.db
        .select()
        .from(postAttachments)
        .where(eq(postAttachments.id, id))
        .limit(1);

      if (!rows[0]) return Ok(null);
      const r = rows[0];
      return Ok({ id: r.id, post_id: r.post_id, fileId: r.fileId, fileName: r.fileName, mimeType: r.mimeType, size: r.size, uploadedAt: r.uploadedAt });
    } catch {
      return Err("Greška pri učitavanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(postId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<PostAttachment>> {
    try {
      const [row] = await this.db
        .insert(postAttachments)
        .values({ post_id: postId, fileId, fileName, mimeType, size })
        .returning();
      return Ok(rowToModel(row));
    } catch {
      return Err("Greška pri čuvanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, postId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(postAttachments)
        .where(and(eq(postAttachments.id, id), eq(postAttachments.post_id, postId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch {
      return Err("Greška pri brisanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
