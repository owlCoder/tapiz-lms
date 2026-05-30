import type { ILogger } from "../../Domain/ports/ILogger";
import { createLogger } from "./logger";

let appLogger: ILogger = createLogger();

export function setAppLogger(logger: ILogger): void {
  appLogger = logger;
}

export function getAppLogger(): ILogger {
  return appLogger;
}
