import type { Result } from "../../../shared/result";
import type { SubmissionFile } from "../../models/SubmissionFile";
import type {
  SubmissionDto,
  MySubmissionDto,
  GradeSubmissionDto,
  UngradedSubmissionDto,
} from "../../dto/knowledge/PracticalActivityDto";

export interface ISubmissionGradingService {
  uploadSubmissionFile(studentId: number, activityId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<SubmissionFile>>;
  deleteSubmissionFile(studentId: number, activityId: number, fileId: number): Promise<Result<void>>;
  getSubmissionFileDownloadUrl(fileId: number, requesterId: number, requesterRole: "student" | "assistant"): Promise<Result<string>>;

  getMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>>;
  getAllSubmissions(assistantId: number, activityId: number): Promise<Result<SubmissionDto[]>>;
  gradeSubmission(assistantId: number, submissionId: number, dto: GradeSubmissionDto): Promise<Result<void>>;
  /** Cross-subject grading queue: every ungraded practical submission across all activities this assistant owns. */
  getGradingQueue(assistantId: number): Promise<Result<UngradedSubmissionDto[]>>;
}
