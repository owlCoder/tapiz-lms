import type { SubjectCaller } from "../../../Application/services/shared/SubjectAccessGuard";
import type { Result } from "../../../shared/result";
import type { PracticalActivity } from "../../models/attendance/PracticalActivity";
import type { ActivityAttachment } from "../../models/attendance/ActivityAttachment";
import type {
  PracticalActivitySummaryDto,
  PracticalActivityDetailDto,
  CreatePracticalActivityDto,
  UpdatePracticalActivityDto,
} from "../../dto/knowledge/PracticalActivityDto";

export interface IPracticalActivityService {
  getActivities(subjectId: number, visibleOnly: boolean, caller: SubjectCaller): Promise<Result<PracticalActivitySummaryDto[]>>;
  getActivity(activityId: number, caller: SubjectCaller): Promise<Result<PracticalActivityDetailDto>>;
  createActivity(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>>;
  updateActivity(assistantId: number, activityId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>>;
  deleteActivity(assistantId: number, activityId: number): Promise<Result<void>>;

  uploadAttachment(assistantId: number, activityId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<ActivityAttachment>>;
  deleteAttachment(assistantId: number, activityId: number, attachmentId: number): Promise<Result<void>>;
  getAttachmentDownloadUrl(attachmentId: number, caller: SubjectCaller): Promise<Result<string>>;
}
