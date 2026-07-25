import { Result } from "../../../shared/result";
import { ScoreColumn } from "../../models/ScoreColumn";

export interface NewColumnSpec {
  name: string;
  type: string;
  maxPoints: number | null;
  passThreshold: number | null;
  isHidden: boolean;
  studentVisible?: boolean;
  releaseAt?: Date | null;
}

/**
 * Fields an assistant may patch on a column. `studentVisible`/`releaseAt` are the student
 * publication gates (#22); `isHidden` remains assistant-side grid collapse only.
 */
export type ColumnUpdate = Partial<{
  name: string;
  maxPoints: number | null;
  passThreshold: number | null;
  formula: string | null;
  isHidden: boolean;
  studentVisible: boolean;
  releaseAt: Date | null;
}>;

export interface IColumnService {
  addColumn(
    assistantId: number, sheetId: number, name: string, type: string, maxPoints: number | null, passThreshold: number | null, formula: string | null) : Promise<Result<ScoreColumn>>;
  // Bulk variants used by template cloning: one access check + one statement instead of N.
  addColumnsBulk(assistantId: number, sheetId: number, cols: NewColumnSpec[]): Promise<Result<ScoreColumn[]>>;
  setFormulasBulk(assistantId: number, sheetId: number, entries: Array<{ colId: number; formula: string }>): Promise<Result<void>>;
  // Copies columns from another sheet the assistant has access to; skips name duplicates.
  copyColumnsFromSheet(assistantId: number, targetSheetId: number, sourceSheetId: number): Promise<Result<{ copied: number; skipped: number }>>;
  updateColumn(assistantId: number, colId: number, updates: ColumnUpdate): Promise<Result<void>>;
  reorderColumns(assistantId: number, sheetId: number, orderedIds: number[]): Promise<Result<void>>;
  deleteColumn(assistantId: number, colId: number): Promise<Result<void>>;
}