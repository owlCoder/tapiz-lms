import type { Result } from "../../shared/result";
import type { PracticalActivity } from "../../Domain/models/PracticalActivity";
import type { ActivityAttachment } from "../../Domain/models/ActivityAttachment";
import type { SubmissionFile } from "../../Domain/models/SubmissionFile";
import type {
  PracticalActivitySummaryDto,
  PracticalActivityDetailDto,
  SubmissionDto,
  MySubmissionDto,
  CreatePracticalActivityDto,
  UpdatePracticalActivityDto,
  GradeSubmissionDto,
} from "../../Domain/dto/knowledge/PracticalActivityDto";
import type { IPracticalActivityService } from "../../Domain/services/facades/IPracticalActivityService";
import type { PracticalActivityBaseService } from "../services/knowledge/PracticalActivityBaseService";

export class PracticalActivityFacade implements IPracticalActivityService {
  constructor(private readonly svc: PracticalActivityBaseService) {}

  getActivities(subjectId: number, visibleOnly: boolean): Promise<Result<PracticalActivitySummaryDto[]>> {
    return this.svc.getActivities(subjectId, visibleOnly);
  }

  getActivity(activityId: number): Promise<Result<PracticalActivityDetailDto>> {
    return this.svc.getActivity(activityId);
  }

  createActivity(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    return this.svc.createActivity(assistantId, subjectId, dto);
  }

  updateActivity(assistantId: number, activityId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    return this.svc.updateActivity(assistantId, activityId, dto);
  }

  deleteActivity(assistantId: number, activityId: number): Promise<Result<void>> {
    return this.svc.deleteActivity(assistantId, activityId);
  }

  uploadAttachment(assistantId: number, activityId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<ActivityAttachment>> {
    return this.svc.uploadAttachment(assistantId, activityId, fileName, mimeType, buffer);
  }

  deleteAttachment(assistantId: number, activityId: number, attachmentId: number): Promise<Result<void>> {
    return this.svc.deleteAttachment(assistantId, activityId, attachmentId);
  }

  getAttachmentDownloadUrl(attachmentId: number): Promise<Result<string>> {
    return this.svc.getAttachmentDownloadUrl(attachmentId);
  }

  uploadSubmissionFile(studentId: number, activityId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<SubmissionFile>> {
    return this.svc.uploadSubmissionFile(studentId, activityId, fileName, mimeType, buffer);
  }

  deleteSubmissionFile(studentId: number, activityId: number, fileId: number): Promise<Result<void>> {
    return this.svc.deleteSubmissionFile(studentId, activityId, fileId);
  }

  getSubmissionFileDownloadUrl(fileId: number, requesterId: number, requesterRole: "student" | "assistant"): Promise<Result<string>> {
    return this.svc.getSubmissionFileDownloadUrl(fileId, requesterId, requesterRole);
  }

  getMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>> {
    return this.svc.getMySubmission(activityId, studentId);
  }

  getAllSubmissions(assistantId: number, activityId: number): Promise<Result<SubmissionDto[]>> {
    return this.svc.getAllSubmissions(assistantId, activityId);
  }

  gradeSubmission(assistantId: number, submissionId: number, dto: GradeSubmissionDto): Promise<Result<void>> {
    return this.svc.gradeSubmission(assistantId, submissionId, dto);
  }
}
