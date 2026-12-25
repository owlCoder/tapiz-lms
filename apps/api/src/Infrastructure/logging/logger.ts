import pino, { type Logger as PinoLoggerInstance, type LoggerOptions } from "pino";
import type { ILogger } from "../../Domain/ports/ILogger";
import { getCorrelationId } from "./requestContext";

function resolveLogLevel(): string {
  return process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "warn" : "debug");
}

function toPinoMeta(meta?: unknown): object | undefined {
  const correlationId = getCorrelationId();
  const base = correlationId !== undefined ? { correlationId } : undefined;
  if (meta === undefined) return base;
  if (meta instanceof Error) return { ...base, err: meta };
  if (typeof meta === "object" && meta !== null) return { ...base, ...meta };
  return { ...base, meta };
}

/**
 * Call sites pass a caught value as `{ error }`, but pino only expands `err`, so the
 * reason was printed as `{}`. A failed Drizzle query carries the bound values (emails,
 * hashes) in its message; the driver's own error is logged instead.
 */
export function describeError(value: unknown): unknown {
  if (!(value instanceof Error)) return value;
  const isQueryError = "query" in value && "params" in value;
  const shown = isQueryError ? value.cause : value;
  if (!(shown instanceof Error)) return { type: value.name, message: "Database query failed" };
  const { code } = shown as { code?: unknown };
  return { type: shown.name, message: shown.message, code, stack: shown.stack };
}

function createPino(options: LoggerOptions = {}): PinoLoggerInstance {
  return pino({
    level: resolveLogLevel(),
    serializers: { err: describeError, error: describeError },
    ...options,
  });
}

class PinoLogger implements ILogger {
  constructor(private readonly logger: PinoLoggerInstance = createPino()) {}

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
  return new PinoLogger(createPino(options));
}
