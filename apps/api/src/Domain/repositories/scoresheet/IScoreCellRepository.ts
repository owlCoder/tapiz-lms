import { Result } from "../../../shared/result";
import { ScoreCellValueDto } from "../../dto/scoresheet/ScoreSheetPayloadDto";

export type ScoreCellScope = { rowId: number } | { columnId: number } | { sheetId: number };

export interface IScoreCellRepository {
  upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>>;
  upsertCells(cells: ScoreCellValueDto[]): Promise<Result<void>>;
  /** True when any cell in the row, column or sheet holds an entered value. */
  hasValues(scope: ScoreCellScope): Promise<Result<boolean>>;
}
