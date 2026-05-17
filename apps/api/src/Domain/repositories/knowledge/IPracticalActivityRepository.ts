import type { Result } from "../../../shared/result";
import type { PracticalActivity } from "../../models/PracticalActivity";
import type { ActivityAttachment } from "../../models/ActivityAttachment";
import type { ActivitySubmission } from "../../models/ActivitySubmission";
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

export interface IPracticalActivityRepository {
  findBySubject(subjectId: number, visibleOnly: boolean): Promise<Result<PracticalActivitySummaryDto[]>>;
  findById(id: number): Promise<Result<PracticalActivityDetailDto | null>>;
  create(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>>;
  update(id: number, assistantId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>>;
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;

  addAttachment(activityId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<ActivityAttachment>>;
  findAttachment(attachmentId: number): Promise<Result<ActivityAttachment | null>>;
  deleteAttachment(attachmentId: number): Promise<Result<void>>;
  findAttachmentsByActivity(activityId: number): Promise<Result<ActivityAttachment[]>>;

  findOrCreateSubmission(activityId: number, studentId: number): Promise<Result<ActivitySubmission>>;
  findSubmission(activityId: number, studentId: number): Promise<Result<ActivitySubmission | null>>;
  findSubmissionById(submissionId: number): Promise<Result<ActivitySubmission | null>>;
  addSubmissionFile(submissionId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<SubmissionFile>>;
  deleteSubmissionFile(fileId: number, submissionId: number): Promise<Result<void>>;
  findSubmissionFile(fileId: number): Promise<Result<SubmissionFile | null>>;
  findSubmissionFiles(submissionId: number): Promise<Result<SubmissionFile[]>>;
  gradeSubmission(submissionId: number, dto: GradeSubmissionDto): Promise<Result<void>>;

  findAllSubmissions(activityId: number): Promise<Result<SubmissionDto[]>>;
  findMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>>;
}
