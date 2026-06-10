import { Result } from "../../../../shared/result";
import { ScoreTransferColumnMappingDto, ScoreTransferResultDto } from "../../../dto/scoresheet/ScoreSheetPayloadDto";

export interface ITransferService {
  transferPoints(assistantId: number, sourceSheetId: number, targetSheetId: number, columnMapping: ScoreTransferColumnMappingDto[], studentIds?: number[]): Promise<Result<ScoreTransferResultDto>>;
}
