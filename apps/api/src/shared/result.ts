import {
  DevHintByMessageCode,
  StatusByMessageCode,
  type MessageCode,
} from "./errorCode";

/**
 * Structured error payload. Carries a stable locale-agnostic `code` (+ optional interpolation
 * `params`) plus an English dev-hint `message`. The frontend owns all user-facing text and
 * renders it from `code`; the API must never emit user-facing prose.
 */
export interface StructuredError {
  readonly code: MessageCode;
  readonly params?: Record<string, string | number>;
  /** English developer hint — for logs/Swagger, never shown to users. */
  readonly message: string;
  /**
   * The underlying thrown error, when this result came from a caught exception.
   *
   * Internal only: `sendError` never serializes it, so a stack trace or driver message can
   * never reach a client. It exists so the original error survives the trip from the
   * repository up to `errorHandler`, which is the single place that reports to Sentinel —
   * reporting from each catch site instead would cost one telemetry flush per failed query,
   * on exactly the requests where the database is already struggling.
   */
  readonly cause?: unknown;
}

/** The dev-hint message behind a `ResultError`, for internal logging / `throw new Error(...)`. */
export function resultErrorMessage(error: ResultError): string {
  return typeof error === "string" ? error : error.message;
}

export function isStructuredError(error: unknown): error is StructuredError {
  return (
    typeof error === "object" &&
    error !== null &&
    typeof (error as { code?: unknown }).code === "string" &&
    typeof (error as { message?: unknown }).message === "string"
  );
}

/**
 * Every failed `Result` carries a `MessageCode`, never prose.
 *
 * This used to be `string | StructuredError` to let a prose-returning migration run gradually.
 * Narrowing it is what makes the rule self-enforcing: a new `Err("some message")` is now a
 * compile error rather than a string that reaches users untranslated, which is how ~600 of them
 * accumulated in the first place. The frontend renders text from `code`; the API never dictates
 * user-facing wording.
 */
export type ResultError = StructuredError;

export type Result<T, E = ResultError> =
  | { ok: true; value: T }
  | { ok: false; error: E; statusCode: number };

export function Ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function Err<E = string>(error: E, statusCode = 500): Result<never, E> {
  return { ok: false, error, statusCode };
}

/**
 * Error result carrying a stable `MessageCode`. The HTTP status comes from the code's
 * `StatusByMessageCode` mapping, so a call site never restates it.
 */
export function ErrCode(
  code: MessageCode,
  params?: Record<string, string | number>,
): Result<never, StructuredError> {
  return Err<StructuredError>(
    { code, params, message: DevHintByMessageCode[code] },
    StatusByMessageCode[code],
  );
}

/**
 * `ErrCode` for a caught exception: same code/status, but keeps the original error attached
 * so `errorHandler` can report it with its real stack trace. Used by `repoTry`.
 */
export function ErrCodeFrom(
  code: MessageCode,
  cause: unknown,
  params?: Record<string, string | number>,
): Result<never, StructuredError> {
  return Err<StructuredError>(
    { code, params, message: DevHintByMessageCode[code], cause },
    StatusByMessageCode[code],
  );
}

/**
 * Bare `StructuredError` for the `sendError` inline-response helper — the same payload
 * `ErrCode` builds, but unwrapped, for routes and middleware that respond directly.
 */
export function structuredError(
  code: MessageCode,
  params?: Record<string, string | number>,
): StructuredError {
  return { code, params, message: DevHintByMessageCode[code] };
}

export function isOk<T, E>(result: Result<T, E>): result is { ok: true; value: T } {
  return result.ok === true;
}

export function isErr<T, E>(result: Result<T, E>): result is { ok: false; error: E; statusCode: number } {
  return result.ok === false;
}
