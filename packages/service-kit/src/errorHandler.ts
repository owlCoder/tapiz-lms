import type { Context } from "hono";

function serialize(value: unknown): string {
  if (value === undefined) return "";
  if (value instanceof Error) return ` | ${value.stack ?? value.message}`;
  try { return ` | ${JSON.stringify(value)}`; } catch { return ` | [unserializable]`; }
}

/** Logs the error under the service's tag and answers 500 without technical details. */
export function createErrorHandler(tag: string) {
  return (err: unknown, c: Context) => {
    console.error(`[${tag}] ERROR Unhandled error${serialize(err)}`);
    return c.json({ error: "Interna greška servera" }, 500);
  };
}
