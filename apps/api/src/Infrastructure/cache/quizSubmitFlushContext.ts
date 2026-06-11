import type { Db } from "../db/index";
import type { ILogger } from "../../Domain/ports/ILogger";
import { getAppLogger } from "../logging/appLogger";
import type { ScoreCellRepository } from "../repositories/scoresheet/ScoreCellRepository";

let flushDb: Db | null = null;
let flushLogger: ILogger | null = null;
let flushScoreCellRepo: ScoreCellRepository | null = null;

export interface QuizSubmitFlushDeps {
  db: Db;
  logger: ILogger;
  scoreCellRepo: ScoreCellRepository;
}

export function configureQuizSubmitBuffer(deps: QuizSubmitFlushDeps): void {
  flushDb = deps.db;
  flushLogger = deps.logger;
  flushScoreCellRepo = deps.scoreCellRepo;
}

export function getFlushLogger(): ILogger {
  return flushLogger ?? getAppLogger();
}

export function getFlushDbOrThrow(): Db {
  if (!flushDb) throw new Error("Quiz submit buffer is not configured");
  return flushDb;
}

export function getFlushScoreCellRepo(): ScoreCellRepository | null {
  return flushScoreCellRepo;
}
