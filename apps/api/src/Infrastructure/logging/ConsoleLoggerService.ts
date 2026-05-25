import type { ILogger } from "../../Domain/ports/ILogger";

function formatMeta(meta?: unknown): unknown {
  if (meta instanceof Error) {
    return { name: meta.name, message: meta.message, stack: meta.stack };
  }
  return meta;
}

export class ConsoleLoggerService implements ILogger {
  info(message: string, meta?: unknown): void {
    process.stdout.write(`[INFO] ${message}${meta !== undefined ? ` ${JSON.stringify(formatMeta(meta))}` : ""}\n`);
  }

  warn(message: string, meta?: unknown): void {
    process.stderr.write(`[WARN] ${message}${meta !== undefined ? ` ${JSON.stringify(formatMeta(meta))}` : ""}\n`);
  }

  error(message: string, meta?: unknown): void {
    process.stderr.write(`[ERROR] ${message}${meta !== undefined ? ` ${JSON.stringify(formatMeta(meta))}` : ""}\n`);
  }

  debug(message: string, meta?: unknown): void {
    process.stdout.write(`[DEBUG] ${message}${meta !== undefined ? ` ${JSON.stringify(formatMeta(meta))}` : ""}\n`);
  }
}
