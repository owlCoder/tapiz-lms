import type { Result } from "../../../../shared/result";
import type { ActivitySubmission } from "../../../models/attendance/ActivitySubmission";
import type { SubmissionFile } from "../../../models/attendance/SubmissionFile";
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
  addSubmissionFile(submissionId: number, fileId: string, fileName: string, mimeType: string, size: number, contentHash: string): Promise<Result<SubmissionFile>>;
  /** Groups submission files by identical contentHash within one activity — exact-match duplicate detection ("AntiCheat"). Only returns groups with 2+ members; files with a null hash (uploaded before this column existed) are excluded. */
  findDuplicateGroups(activityId: number): Promise<Result<{ contentHash: string; files: { submissionId: number; studentId: number; studentName: string; fileId: number; fileName: string }[] }[]>>;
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
