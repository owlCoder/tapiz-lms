import type { Result } from "../../../shared/result";
import type {
  StudentImportCommitResult,
  StudentImportPreviewResult,
} from "../../dto/admin/StudentImportDto";

export interface IStudentImportService {
  /** Dry run: classifies every row as create/conflict/error and writes nothing. */
  preview(csv: string): Promise<Result<StudentImportPreviewResult>>;
  /**
   * Creates the rows that are still valid at commit time. Create-only — a row matching an existing
   * student is reported as a conflict and left untouched.
   */
  commit(
    csv: string,
    universityId: number | null,
    facultyId: number,
  ): Promise<Result<StudentImportCommitResult>>;
}
