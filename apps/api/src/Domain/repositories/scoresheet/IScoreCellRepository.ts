import { Result } from "../../../shared/result";
import { ScoreCellValueDto } from "../../dto/scoresheet/ScoreSheetPayloadDto";

export interface IScoreCellRepository {
  upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>>;
  upsertCells(cells: ScoreCellValueDto[]): Promise<Result<void>>;
}
