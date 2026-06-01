import { Result } from "../../../shared/result";
import {
  BulkGradeCommitResult,
  BulkGradeCommitRow,
  BulkGradePreviewResult,
} from "../../dto/scoresheet/BulkGradeImportDto";

export interface IBulkGradeImportService {
  /** Parse + validate a CSV against a target sheet/column. Performs NO writes. */
  preview(
    assistantId: number,
    sheetId: number,
    columnId: number,
    csv: string,
  ): Promise<Result<BulkGradePreviewResult>>;

  /** Re-validate the submitted rows and apply the valid ones via the grade-write path. */
  commit(
    assistantId: number,
    sheetId: number,
    columnId: number,
    rows: BulkGradeCommitRow[],
  ): Promise<Result<BulkGradeCommitResult>>;
}
