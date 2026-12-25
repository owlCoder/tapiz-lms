import { Result } from "../../../shared/result";
import { ScoreChangeDto, ScoreChangeOrigin } from "../../dto/scoresheet/ScoreChangeDto";
import { ScoreCellValueDto } from "../../dto/scoresheet/ScoreSheetPayloadDto";

export type ScoreCellScope = { rowId: number } | { columnId: number } | { sheetId: number };

export interface IScoreCellRepository {
  /** Writes the value and records the change in the same transaction. */
  upsertCell(rowId: number, columnId: number, value: string, origin: ScoreChangeOrigin): Promise<Result<void>>;
  upsertCells(cells: ScoreCellValueDto[], origin: ScoreChangeOrigin): Promise<Result<void>>;
  /** Newest first. */
  listChanges(sheetId: number, rowId: number | undefined, limit: number): Promise<Result<ScoreChangeDto[]>>;
  /** True when any cell in the row, column or sheet holds an entered value. */
  hasValues(scope: ScoreCellScope): Promise<Result<boolean>>;
}
