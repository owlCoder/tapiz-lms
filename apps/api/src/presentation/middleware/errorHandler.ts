import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { getAppLogger } from "../../Infrastructure/logging/appLogger";
import { isStructuredError, type StructuredError } from "../../shared/result";
import { DevHintBySuccessCode, type SuccessCode } from "../../shared/successCode";

/** A statusCode outside the valid HTTP error range would crash response writing — clamp to 500. */
function toErrorStatus(statusCode: number): Parameters<Context["json"]>[1] {
  const valid = Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599;
  return (valid ? statusCode : 500) as Parameters<Context["json"]>[1];
}

/** Global Hono error handler — registered via app.onError() */
export async function errorHandler(err: unknown, c: Context): Promise<Response> {
  if (err instanceof HTTPException) {
    // An HTTPException may carry a StructuredError as its `cause` (e.g. the auth
    // middleware) so token/session failures emit a stable, locale-agnostic `code`
    // like the rest of the API instead of raw English prose. Falls back to the
    // legacy `{ message }` shape when no structured cause is present.
    if (isStructuredError(err.cause)) {
      return c.json(
        { code: err.cause.code, params: err.cause.params, message: err.cause.message, requestId: c.get("correlationId") },
        err.status,
      );
    }
    return c.json({ message: err.message, requestId: c.get("correlationId") }, err.status);
  }
  getAppLogger().error("[errorHandler] Unhandled error", err);

  return c.json({ code: "INTERNAL_ERROR", message: "Greška na serveru", requestId: c.get("correlationId") }, 500);
}

/**
 * Inline helper for early-return error responses inside handlers.
 *
 * Emits `{ code, params, message }` — the frontend renders user-facing text from `code`;
 * `message` is an English dev hint for logs and Swagger.
 */
export function sendError(c: Context, error: string | StructuredError, statusCode: number): Response {
  const status = toErrorStatus(statusCode);
  if (isStructuredError(error)) {
    return c.json({ code: error.code, params: error.params, message: error.message, requestId: c.get("correlationId") }, status);
  }
  return c.json({ message: error, requestId: c.get("correlationId") }, status);
}

/**
 * Success-response helper mirroring `sendError` for the success i18n catalog.
 *
 * Emits `{ code, params?, message }` where `code` is a stable, locale-agnostic
 * `SuccessCode`, `message` is an English developer hint (logs/Swagger — NOT shown
 * to users), and `params` carries runtime interpolation values (e.g. counts).
 * Extra response fields (e.g. `temporaryPassword`, `enrolled`) merge via `extra`.
 */
export function sendSuccess(
  c: Context,
  code: SuccessCode,
  options?: {
    status?: number;
    params?: Record<string, string | number>;
    extra?: Record<string, unknown>;
  },
): Response {
  const status = (options?.status ?? 200) as Parameters<Context["json"]>[1];
  return c.json(
    {
      code,
      ...(options?.params ? { params: options.params } : {}),
      message: DevHintBySuccessCode[code],
      ...(options?.extra ?? {}),
    },
    status,
  );
}
