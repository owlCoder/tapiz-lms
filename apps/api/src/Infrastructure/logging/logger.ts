import pino, { type Logger as PinoLoggerInstance, type LoggerOptions } from "pino";
import type { ILogger } from "../../Domain/ports/ILogger";

function resolveLogLevel(): string {
  return process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "warn" : "debug");
}

function toPinoMeta(meta?: unknown): object | undefined {
  if (meta === undefined) return undefined;
  if (meta instanceof Error) return { err: meta };
  if (typeof meta === "object" && meta !== null) return meta;
  return { meta };
}

export class PinoLogger implements ILogger {
  constructor(private readonly logger: PinoLoggerInstance = pino({ level: resolveLogLevel() })) {}

  info(message: string, meta?: unknown): void {
    const payload = toPinoMeta(meta);
    payload ? this.logger.info(payload, message) : this.logger.info(message);
  }

  warn(message: string, meta?: unknown): void {
    const payload = toPinoMeta(meta);
    payload ? this.logger.warn(payload, message) : this.logger.warn(message);
  }

  error(message: string, meta?: unknown): void {
    const payload = toPinoMeta(meta);
    payload ? this.logger.error(payload, message) : this.logger.error(message);
  }

  debug(message: string, meta?: unknown): void {
    const payload = toPinoMeta(meta);
    payload ? this.logger.debug(payload, message) : this.logger.debug(message);
  }
}

export function createLogger(options: LoggerOptions = {}): ILogger {
  return new PinoLogger(pino({ level: resolveLogLevel(), ...options }));
}
