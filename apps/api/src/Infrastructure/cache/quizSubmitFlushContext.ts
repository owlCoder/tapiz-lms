import type { Db } from "../db/index";
import type { ILogger } from "../../Domain/ports/ILogger";
import type { ScoreCellRepository } from "../repositories/scoresheet/ScoreCellRepository";

export interface QuizSubmitFlushDeps {
  db: Db;
  logger: ILogger;
  scoreCellRepo: ScoreCellRepository;
}
