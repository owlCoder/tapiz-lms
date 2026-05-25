import type { ILogger } from "@Domain/ports/ILogger";
import { ConsoleLoggerService } from "@Infrastructure/logging/ConsoleLoggerService";

let appLogger: ILogger = new ConsoleLoggerService("App");

export function setAppLogger(logger: ILogger): void {
  appLogger = logger;
}

export function getAppLogger(): ILogger {
  return appLogger;
}
