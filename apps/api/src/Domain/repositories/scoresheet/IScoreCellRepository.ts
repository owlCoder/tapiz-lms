import { Result } from "../../../core/Result";

export interface IScoreCellRepository {
  upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>>;
}