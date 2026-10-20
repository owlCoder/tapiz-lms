import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { activityAttachments } from "../../db/schema";
import { ActivityAttachment } from "../../../Domain/models/attendance/ActivityAttachment";
import type { IActivityAttachmentRepository } from "../../../Domain/repositories/knowledge/practical/IActivityAttachmentRepository";
import { Ok, type Result, ErrCodeFrom } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { rowToAttachment } from "./practicalActivityRowMappers";
import { insertAndReturn } from "../shared/mysqlWrites";

export class ActivityAttachmentRepository implements IActivityAttachmentRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async addAttachment(activityId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<ActivityAttachment>> {
    try {
      const row = await insertAndReturn(this.db, activityAttachments, { activity_id: activityId, fileId, fileName, mimeType, size });
      return Ok(rowToAttachment(row));
    } catch (err) {
      this.logger.error("[ActivityAttachmentRepository.addAttachment]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findAttachment(attachmentId: number): Promise<Result<ActivityAttachment | null>> {
    try {
      const rows = await this.db.select().from(activityAttachments).where(eq(activityAttachments.id, attachmentId)).limit(1);
      return Ok(rows[0] ? rowToAttachment(rows[0]) : null);
    } catch (err) {
      this.logger.error("[ActivityAttachmentRepository.findAttachment]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async deleteAttachment(attachmentId: number): Promise<Result<void>> {
    try {
      await this.db.delete(activityAttachments).where(eq(activityAttachments.id, attachmentId));
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[ActivityAttachmentRepository.deleteAttachment]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findAttachmentsByActivity(activityId: number): Promise<Result<ActivityAttachment[]>> {
    try {
      const rows = await this.db.select().from(activityAttachments).where(eq(activityAttachments.activity_id, activityId));
      return Ok(rows.map(rowToAttachment));
    } catch (err) {
      this.logger.error("[ActivityAttachmentRepository.findAttachmentsByActivity]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }
}
