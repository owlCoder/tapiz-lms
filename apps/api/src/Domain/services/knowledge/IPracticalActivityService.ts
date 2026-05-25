import type { Result } from "../../../shared/result";
import type { PracticalActivity } from "../../models/PracticalActivity";
import type { ActivityAttachment } from "../../models/ActivityAttachment";
import type { SubmissionFile } from "../../models/SubmissionFile";
import type {
  PracticalActivitySummaryDto,
  PracticalActivityDetailDto,
  SubmissionDto,
  MySubmissionDto,
  CreatePracticalActivityDto,
  UpdatePracticalActivityDto,
  GradeSubmissionDto,
} from "../../dto/knowledge/PracticalActivityDto";

export interface IPracticalActivityService {
  getActivities(subjectId: number, visibleOnly: boolean): Promise<Result<PracticalActivitySummaryDto[]>>;
  getActivity(activityId: number): Promise<Result<PracticalActivityDetailDto>>;
  createActivity(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>>;
  updateActivity(assistantId: number, activityId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>>;
  deleteActivity(assistantId: number, activityId: number): Promise<Result<void>>;

  uploadAttachment(assistantId: number, activityId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<ActivityAttachment>>;
  deleteAttachment(assistantId: number, activityId: number, attachmentId: number): Promise<Result<void>>;
  getAttachmentDownloadUrl(attachmentId: number): Promise<Result<string>>;

  uploadSubmissionFile(studentId: number, activityId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<SubmissionFile>>;
  deleteSubmissionFile(studentId: number, activityId: number, fileId: number): Promise<Result<void>>;
  getSubmissionFileDownloadUrl(fileId: number, requesterId: number, requesterRole: "student" | "assistant"): Promise<Result<string>>;

  getMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>>;
  getAllSubmissions(assistantId: number, activityId: number): Promise<Result<SubmissionDto[]>>;
  gradeSubmission(assistantId: number, submissionId: number, dto: GradeSubmissionDto): Promise<Result<void>>;
}
