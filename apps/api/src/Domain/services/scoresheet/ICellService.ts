import { Result } from "../../../shared/result";
import { ScoreChangeDto } from "../../dto/scoresheet/ScoreChangeDto";

export interface ICellService {
  setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>>;
  listChanges(assistantId: number, sheetId: number, rowId?: number): Promise<Result<ScoreChangeDto[]>>;
}
