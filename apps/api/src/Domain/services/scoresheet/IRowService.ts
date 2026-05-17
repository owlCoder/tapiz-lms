import { Result } from "../../../shared/result";
import { ScoreRow } from "../../../Domain/models/ScoreRow";

export interface IRowService {
  addRow(assistantId: number, sheetId: number, studentId: number | null, studentName: string | null, indexNumber: string | null): Promise<Result<ScoreRow>>;
  deleteRow(assistantId: number, rowId: number): Promise<Result<void>>;
}