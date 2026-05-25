import { Result } from "../../../shared/result";

export interface IScoreCellRepository {
  upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>>;
  upsertCells(cells: { rowId: number; columnId: number; value: string }[]): Promise<Result<void>>;
}