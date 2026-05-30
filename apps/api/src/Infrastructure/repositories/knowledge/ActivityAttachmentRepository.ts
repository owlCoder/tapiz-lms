import { eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { activityAttachments } from "../../db/schema";
import { ActivityAttachment } from "../../../Domain/models/ActivityAttachment";
import type { IActivityAttachmentRepository } from "../../../Domain/repositories/knowledge/practical/IActivityAttachmentRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { rowToAttachment } from "./practicalActivityRowMappers";

export class ActivityAttachmentRepository implements IActivityAttachmentRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async addAttachment(activityId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<ActivityAttachment>> {
    try {
      const [row] = await this.db.insert(activityAttachments).values({ activity_id: activityId, fileId, fileName, mimeType, size }).returning();
      return Ok(rowToAttachment(row));
    } catch (err) {
      this.logger.error("[ActivityAttachmentRepository.addAttachment]", err);
      return Err("Greška pri dodavanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttachment(attachmentId: number): Promise<Result<ActivityAttachment | null>> {
    try {
      const rows = await this.db.select().from(activityAttachments).where(eq(activityAttachments.id, attachmentId)).limit(1);
      return Ok(rows[0] ? rowToAttachment(rows[0]) : null);
    } catch (err) {
      this.logger.error("[ActivityAttachmentRepository.findAttachment]", err);
      return Err("Greška pri učitavanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteAttachment(attachmentId: number): Promise<Result<void>> {
    try {
      await this.db.delete(activityAttachments).where(eq(activityAttachments.id, attachmentId));
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[ActivityAttachmentRepository.deleteAttachment]", err);
      return Err("Greška pri brisanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttachmentsByActivity(activityId: number): Promise<Result<ActivityAttachment[]>> {
    try {
      const rows = await this.db.select().from(activityAttachments).where(eq(activityAttachments.activity_id, activityId));
      return Ok(rows.map(rowToAttachment));
    } catch (err) {
      this.logger.error("[ActivityAttachmentRepository.findAttachmentsByActivity]", err);
      return Err("Greška pri učitavanju fajlova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
