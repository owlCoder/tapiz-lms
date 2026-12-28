export interface ILogger {
  info(message: string, meta?: unknown): void;
  warn(message: string, meta?: unknown): void;
  error(message: string, meta?: unknown): void;
  debug(message: string, meta?: unknown): void;
}

function serialize(meta?: unknown): string {
  if (meta === undefined) return "";
  if (meta instanceof Error) return ` | ${meta.stack ?? meta.message}`;
  try { return ` | ${JSON.stringify(meta)}`; } catch { return ` | [unserializable]`; }
}

function resolveLevel(): number {
  const l = process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "warn" : "debug");
  return l === "debug" ? 0 : l === "info" ? 1 : l === "warn" ? 2 : 3;
}

class ConsoleLogger implements ILogger {
  private readonly level = resolveLevel();
  private readonly prefix: string;
  constructor(prefix = "[excel]") { this.prefix = prefix; }

  info(msg: string, meta?: unknown): void  { if (this.level <= 1) console.info( `${this.prefix} INFO  ${msg}${serialize(meta)}`); }
  warn(msg: string, meta?: unknown): void  { if (this.level <= 2) console.warn( `${this.prefix} WARN  ${msg}${serialize(meta)}`); }
  error(msg: string, meta?: unknown): void {                       console.error(`${this.prefix} ERROR ${msg}${serialize(meta)}`); }
  debug(msg: string, meta?: unknown): void { if (this.level <= 0) console.debug(`${this.prefix} DEBUG ${msg}${serialize(meta)}`); }
}

export function createLogger(prefix?: string): ILogger {
  return new ConsoleLogger(prefix);
}
