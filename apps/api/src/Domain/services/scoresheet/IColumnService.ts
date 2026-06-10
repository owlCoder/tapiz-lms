import { Result } from "../../../shared/result";
import { ScoreColumn } from "../../models/ScoreColumn";

export interface IColumnService {
  addColumn(
    assistantId: number, sheetId: number, name: string, type: string, maxPoints: number | null, passThreshold: number | null, formula: string | null) : Promise<Result<ScoreColumn>>;
  updateColumn(assistantId: number, colId: number, updates: Partial<{ name: string; maxPoints: number | null; passThreshold: number | null; formula: string | null; isHidden: boolean }>): Promise<Result<void>>;
  reorderColumns(assistantId: number, sheetId: number, orderedIds: number[]): Promise<Result<void>>;
  deleteColumn(assistantId: number, colId: number): Promise<Result<void>>;
}