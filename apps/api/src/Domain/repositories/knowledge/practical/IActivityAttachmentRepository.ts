import type { Result } from "../../../../shared/result";
import type { ActivityAttachment } from "../../../models/attendance/ActivityAttachment";

export interface IActivityAttachmentRepository {
  addAttachment(activityId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<ActivityAttachment>>;
  findAttachment(attachmentId: number): Promise<Result<ActivityAttachment | null>>;
  deleteAttachment(attachmentId: number): Promise<Result<void>>;
  findAttachmentsByActivity(activityId: number): Promise<Result<ActivityAttachment[]>>;
}
