import { Result } from "../../../shared/result";
import { ScoreRow } from "../../models/ScoreRow";

export interface IRowService {
  addRow(assistantId: number, sheetId: number, studentId: number | null, studentName: string | null, indexNumber: string | null): Promise<Result<ScoreRow>>;
  deleteRow(assistantId: number, rowId: number): Promise<Result<void>>;
  updateRowInfo(assistantId: number, rowId: number, studentName: string | null | undefined, indexNumber: string | null | undefined): Promise<Result<void>>;
}