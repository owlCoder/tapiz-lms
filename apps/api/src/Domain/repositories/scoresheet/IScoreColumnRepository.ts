import { Result } from "../../../shared/result";
import { ScoreColumn } from "../../models/ScoreColumn";

export interface IScoreColumnRepository {
  addColumn(data: Partial<ScoreColumn>): Promise<Result<ScoreColumn>>;
  updateColumn(colId: number, updates: Partial<ScoreColumn>): Promise<Result<void>>;
  reorderColumns(orderedIds: number[]): Promise<Result<void>>;
  deleteColumn(colId: number): Promise<Result<void>>;
  findColumnById(colId: number): Promise<Result<ScoreColumn | null>>;
}