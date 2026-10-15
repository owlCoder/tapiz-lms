import type { Db } from "../db/index";
import { buildRepositories } from "./repositories";
import { buildServices } from "./services";
import { configureAttendanceBuffer, startAttendanceFlushWorker } from "../cache/attendanceBuffer";
import { QuizSubmitFlushService } from "../cache/quizSubmitFlush";
import { createLogger } from "../logging/logger";
import { setAppLogger } from "../logging/appLogger";
import { setValkeyLogger } from "../cache/valkeyClient";
import { configureSessionFamilyAccess } from "../../Application/services/auth/token/sessionFamilyAccess";
import { valkeySessionRevocationStore } from "../cache/sessionRevocationCache";
import { buildAppRouters, type AppRouters } from "./buildAppRouters";
import type { IPlanDefinitionService } from "../../Domain/services/plan/IPlanDefinitionService";

export interface AppContainer {
  routers: AppRouters;
  planDefinitionService: IPlanDefinitionService;
  quizSubmitFlush: QuizSubmitFlushService;
}

export function buildContainer(db: Db): AppContainer {
  const logger = createLogger();
  setAppLogger(logger);
  setValkeyLogger(logger);

  const repos = buildRepositories(db, logger);
  const services = buildServices(repos, logger, db);
  configureSessionFamilyAccess(
    (userId, role, familyId) => repos.refreshTokenRepo.isFamilyRevoked(userId, role, familyId),
    valkeySessionRevocationStore,
  );
  configureAttendanceBuffer({ db, logger: services.logger });

  const quizSubmitFlush = new QuizSubmitFlushService({
    db,
    logger: services.logger,
    scoreCellRepo: repos.cellRepo,
  });
  const routers = buildAppRouters(services, repos, quizSubmitFlush);

  return { routers, planDefinitionService: services.planDefinitionService, quizSubmitFlush };
}

export function startWorkers(
  quizSubmitFlush: Pick<QuizSubmitFlushService, "startWorker">,
  startAttendanceWorker: () => void = startAttendanceFlushWorker,
): void {
  startAttendanceWorker();
  quizSubmitFlush.startWorker();
}
