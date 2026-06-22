import {
  DevHintByMessageCode,
  StatusByMessageCode,
  type MessageCode,
} from "./errorCode";

/**
 * Structured error payload (plan 07). Carries a stable locale-agnostic `code`
 * (+ optional interpolation `params`) plus an English dev-hint `message` (logs/
 * Swagger only). `sendError` detects this shape and emits `{ code, params, message }`.
 */
export interface StructuredError {
  readonly code: MessageCode;
  readonly params?: Record<string, string | number>;
  /** English developer hint — for logs/Swagger, never shown to users. */
  readonly message: string;
}

/** Extract a plain string from a `ResultError` (the dev-hint message for structured errors). For internal logging / `throw new Error(...)`. */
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
 * The error channel defaults to `string | StructuredError` so legacy
 * `Err("prose")` and code-carrying `ErrCode(...)` both satisfy `Result<T>`
 * without per-method annotation changes (plan 07, backward-compatible).
 */
export type ResultError = string | StructuredError;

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
 * Code-carrying error result (plan 07). Returns a standard `Err` whose error
 * channel is a `StructuredError` and whose `statusCode` comes from the code's
 * `StatusByMessageCode` mapping. Backward-compatible: `sendError` always emits a
 * `message` (the English dev hint) alongside the new `code`/`params`.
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
 * Build a bare `StructuredError` for the `sendError` inline-response helper in
 * routes/middleware (plan 07). Same code/params/dev-hint contract as `ErrCode`,
 * but returns the error payload directly (not wrapped in a `Result`) so it can be
 * passed to `sendError(c, structuredError(MessageCode.X), status)`.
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
