import type { Result } from "../../../../shared/result";
import type { ActivitySubmission } from "../../../models/ActivitySubmission";
import type { SubmissionFile } from "../../../models/SubmissionFile";
import type {
  SubmissionDto,
  MySubmissionDto,
  GradeSubmissionDto,
  UngradedSubmissionDto,
} from "../../../dto/knowledge/PracticalActivityDto";

export interface IActivitySubmissionRepository {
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
  /** All submission files (with storage fileId) across every submission for an activity — used to clean up storage before deleting the activity. */
  findAllSubmissionFilesByActivity(activityId: number): Promise<Result<SubmissionFile[]>>;
  /** All ungraded (score IS NULL) submissions across every practical activity owned by this assistant — cross-subject grading queue. */
  findUngradedSubmissionsForAssistant(assistantId: number): Promise<Result<UngradedSubmissionDto[]>>;
}
