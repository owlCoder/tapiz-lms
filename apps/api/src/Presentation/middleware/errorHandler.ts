import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { AppError } from "../../shared/errors";
import { getAppLogger } from "../../Infrastructure/logging/appLogger";
import { isStructuredError, type StructuredError } from "../../shared/result";

/** A statusCode outside the valid HTTP error range would crash response writing — clamp to 500. */
function toErrorStatus(statusCode: number): Parameters<Context["json"]>[1] {
  const valid = Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599;
  return (valid ? statusCode : 500) as Parameters<Context["json"]>[1];
}

/** Global Hono error handler — registered via app.onError() */
export function errorHandler(err: unknown, c: Context): Response {
  if (err instanceof HTTPException) {
    return c.json({ message: err.message }, err.status);
  }
  if (err instanceof AppError) {
    return c.json({ message: err.message }, toErrorStatus(err.statusCode));
  }
  getAppLogger().error("[errorHandler] Unhandled error", err);
  return c.json({ message: "Greška na serveru" }, 500);
}

/**
 * Inline helper for early-return error responses inside handlers.
 *
 * Backward-compatible (plan 07): when `error` is a plain string it emits
 * `{ message }` exactly as before. When it's a `StructuredError` (from `ErrCode`)
 * it emits `{ code, params, message }` — `message` stays as an English dev hint
 * so the existing UI sites reading `response.data.message` keep working.
 */
export function sendError(c: Context, error: string | StructuredError, statusCode: number): Response {
  const status = toErrorStatus(statusCode);
  if (isStructuredError(error)) {
    return c.json({ code: error.code, params: error.params, message: error.message }, status);
  }
  return c.json({ message: error }, status);
}
