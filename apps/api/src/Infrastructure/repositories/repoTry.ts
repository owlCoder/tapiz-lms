import { Ok, ErrCodeFrom, type Result } from "../../shared/result";
import type { MessageCode } from "../../shared/errorCode";
import { getAppLogger } from "../logging/appLogger";

/**
 * Runs a repository query and converts a thrown driver error into a `Result`.
 *
 * Exists because ~450 catch blocks in this layer discarded the error entirely (`catch {}`),
 * which left production incidents with nothing to go on: a connection-pool exhaustion, a
 * constraint violation and a malformed-row crash all surfaced as the same opaque failure.
 *
 * Two things are preserved that a bare catch threw away:
 *  - the error is logged through pino, so it carries the request's `correlationId`;
 *  - the original error is attached as `cause`, so `errorHandler` can report it to Sentinel
 *    with a real stack trace. Reporting happens there, once per request, rather than here —
 *    telemetry must be flushed before the serverless instance freezes, and one flush per
 *    failed query would multiply that cost exactly when the database is already degraded.
 *
 * `op` is the log label; use `"ClassName.methodName"` so a log line points at one call site.
 */
export async function repoTry<T>(
  op: string,
  code: MessageCode,
  query: () => Promise<T | Result<T>>,
): Promise<Result<T>> {
  try {
    const value = await query();
    // A query may return a `Result` itself for an expected, non-exceptional outcome — e.g. an
    // `onConflictDoNothing()` insert that matched nothing returning ATTENDANCE_ALREADY_RECORDED.
    // Passing it through instead of wrapping keeps that a single `Result`, since a
    // `Result<Result<T>>` would make `.ok` describe the wrapper and hide the real verdict.
    return isResult<T>(value) ? value : Ok(value);
  } catch (e) {
    getAppLogger().error(`[${op}]`, e);
    return ErrCodeFrom(code, e);
  }
}

function isResult<T>(value: unknown): value is Result<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { ok?: unknown }).ok === "boolean" &&
    ("value" in value || "error" in value)
  );
}
