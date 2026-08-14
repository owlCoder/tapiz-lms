import type { Result } from "../../../shared/result";
import type {
  ExamPaperPackageDto,
  ExamPaperPackageSummaryDto,
  ExamPaperSnapshotInput,
} from "../../dto/exam/ExamDto";

export interface IExamPaperRepository {
  listBySubject(subjectId: number): Promise<Result<ExamPaperPackageSummaryDto[]>>;
  getById(packageId: number): Promise<Result<ExamPaperPackageDto>>;
  createSnapshot(createdBy: number, input: ExamPaperSnapshotInput): Promise<Result<ExamPaperPackageDto>>;
  finalize(packageId: number, finalizedBy: number): Promise<Result<ExamPaperPackageDto>>;
}
