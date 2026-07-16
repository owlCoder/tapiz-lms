import { Result } from "../../../shared/result";
import { ScoreDistribution } from "../../dto/scoresheet/ScoreDistribution";

export interface IScoreDistributionService {
  getDistribution(assistantId: number, sheetId: number, columnId?: number): Promise<Result<ScoreDistribution>>;
}
